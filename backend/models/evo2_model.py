"""
EVO2 Model Singleton Wrapper

Loads the EVO2 7B model once at startup and provides scoring methods.
Designed for GB10 unified memory architecture.
"""
import logging
from threading import Lock
from typing import Optional

logger = logging.getLogger(__name__)


class Evo2ModelSingleton:
    """
    Singleton wrapper for EVO2 model.
    Ensures model is loaded only once and shared across all requests.
    """
    _instance: Optional['Evo2ModelSingleton'] = None
    _lock = Lock()

    def __new__(cls) -> 'Evo2ModelSingleton':
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def initialize(self, model_name: str = "evo2_7b", device: str = "cuda:0") -> None:
        """
        Load EVO2 model into GPU memory.

        Args:
            model_name: Name of the EVO2 model to load (e.g., 'evo2_7b')
            device: Device to load model on (e.g., 'cuda:0')
        """
        if self._initialized:
            logger.info("EVO2 model already initialized")
            return

        try:
            import torch
            from evo2 import Evo2

            logger.info(f"Loading EVO2 model '{model_name}'...")
            logger.info(f"CUDA available: {torch.cuda.is_available()}")

            if torch.cuda.is_available():
                logger.info(f"GPU: {torch.cuda.get_device_name(0)}")
                logger.info(f"GPU Memory: {torch.cuda.get_device_properties(0).total_memory / 1e9:.1f} GB")

            self.model = Evo2(model_name)
            self.device = device if torch.cuda.is_available() else 'cpu'
            self.model_name = model_name

            logger.info(f"EVO2 model loaded successfully on device: {self.device}")
            self._initialized = True

        except ImportError as e:
            logger.error(f"Failed to import EVO2: {e}")
            logger.warning("Running in mock mode - predictions will be simulated")
            self._mock_mode = True
            self._initialized = True
            self.model_name = "mock"
            self.device = "cpu"

        except Exception as e:
            logger.error(f"Failed to load EVO2 model: {e}")
            logger.warning("Running in mock mode - predictions will be simulated")
            self._mock_mode = True
            self._initialized = True
            self.model_name = "mock"
            self.device = "cpu"

    def score_sequence(self, sequence: str) -> float:
        """
        Score a DNA sequence using EVO2.

        Args:
            sequence: DNA sequence string (A, C, G, T)

        Returns:
            Mean log probability score across all positions
        """
        if not self._initialized:
            raise RuntimeError("Model not initialized. Call initialize() first.")

        # Mock mode for testing without GPU
        if getattr(self, '_mock_mode', False):
            import random
            return random.uniform(-0.002, 0.001)

        import torch

        # Tokenize sequence
        input_ids = torch.tensor(
            self.model.tokenizer.tokenize(sequence),
            dtype=torch.int,
        ).unsqueeze(0).to(self.device)

        with torch.no_grad():
            result = self.model(input_ids)
            # Result is (outputs_tuple, embeddings) where outputs_tuple is (logits, None)
            outputs_tuple = result[0]
            logits = outputs_tuple[0]  # Shape: (batch, seq_len, vocab_size)

            # Calculate log probabilities
            log_probs = torch.nn.functional.log_softmax(logits, dim=-1)

            # Get log prob of actual tokens (teacher forcing)
            # log_probs shape: (batch, seq_len, vocab_size)
            # We want to get the probability of each next token
            targets = input_ids[0, 1:]  # shape: (seq_len - 1,)
            log_probs_shifted = log_probs[0, :-1]  # shape: (seq_len - 1, vocab_size)
            token_log_probs = log_probs_shifted.gather(1, targets.unsqueeze(-1).long()).squeeze(-1)

            mean_log_prob = token_log_probs.mean().item()

        return mean_log_prob

    def score_sequences(self, sequences: list[str]) -> list[float]:
        """
        Score multiple sequences.

        Args:
            sequences: List of DNA sequences

        Returns:
            List of mean log probability scores
        """
        return [self.score_sequence(seq) for seq in sequences]

    def score_variant(
        self,
        ref_sequence: str,
        var_sequence: str,
        position: int
    ) -> dict:
        """
        Score a variant by comparing reference and variant sequences.

        Args:
            ref_sequence: Reference DNA sequence
            var_sequence: Variant DNA sequence (with mutation)
            position: Position of the variant in the window

        Returns:
            Dict with ref_score, var_score, delta_score
        """
        ref_score = self.score_sequence(ref_sequence)
        var_score = self.score_sequence(var_sequence)
        delta_score = var_score - ref_score

        return {
            'ref_score': ref_score,
            'var_score': var_score,
            'delta_score': delta_score,
            'variant_position': position
        }

    @property
    def is_ready(self) -> bool:
        """Check if model is loaded and ready for inference."""
        return self._initialized

    @property
    def is_mock(self) -> bool:
        """Check if running in mock mode (no GPU)."""
        return getattr(self, '_mock_mode', False)

    def get_memory_usage(self) -> dict:
        """Get current GPU memory usage."""
        if getattr(self, '_mock_mode', False):
            return {'mock_mode': True}

        try:
            import torch
            if torch.cuda.is_available():
                return {
                    'allocated_gb': torch.cuda.memory_allocated() / 1e9,
                    'reserved_gb': torch.cuda.memory_reserved() / 1e9,
                    'max_allocated_gb': torch.cuda.max_memory_allocated() / 1e9,
                }
        except Exception:
            pass
        return {}

    def generate(
        self,
        prompt: str,
        length: int = 6000,
        temperature: float = 0.8,
        top_k: int = 50,
        use_kv_cache: bool = True,
        progress_callback = None
    ) -> str:
        """
        Generate a DNA sequence using EVO2.

        Args:
            prompt: Starting DNA sequence (e.g., 'GAGTTT')
            length: Total length of sequence to generate
            temperature: Sampling temperature (0.7-0.9 optimal for phages)
            top_k: Top-k sampling parameter
            use_kv_cache: Use KV cache for faster generation
            progress_callback: Optional callback function(current, total, elapsed_time)

        Returns:
            Generated DNA sequence
        """
        if not self._initialized:
            raise RuntimeError("Model not initialized. Call initialize() first.")

        import time
        start_time = time.time()

        # Mock mode for testing without GPU
        if getattr(self, '_mock_mode', False):
            import random
            bases = ['A', 'C', 'G', 'T']
            generated = ''.join(random.choices(bases, k=length - len(prompt)))
            return prompt + generated

        import torch
        import torch.nn.functional as F

        # Tokenize prompt
        input_ids = torch.tensor(
            self.model.tokenizer.tokenize(prompt),
            dtype=torch.int,
        ).unsqueeze(0).to(self.device)

        generated_sequence = prompt
        current_length = len(prompt)

        with torch.no_grad():
            while current_length < length:
                # Forward pass
                result = self.model(input_ids)
                outputs_tuple = result[0]
                logits = outputs_tuple[0]  # Shape: (batch, seq_len, vocab_size)

                # Get logits for next token
                next_token_logits = logits[0, -1, :] / temperature

                # Apply top-k filtering
                if top_k > 0:
                    top_k_logits, top_k_indices = torch.topk(next_token_logits, top_k)
                    next_token_logits = torch.full_like(next_token_logits, float('-inf'))
                    next_token_logits.scatter_(0, top_k_indices, top_k_logits)

                # Sample next token
                probs = F.softmax(next_token_logits, dim=-1)
                next_token = torch.multinomial(probs, num_samples=1)

                # Decode token to DNA base
                next_base = self.model.tokenizer.detokenize([next_token.item()])

                # Append to sequence
                generated_sequence += next_base
                current_length += len(next_base)

                # Update input_ids for next iteration
                if use_kv_cache:
                    # Only use the new token
                    input_ids = next_token.unsqueeze(0)
                else:
                    # Concatenate all tokens (slower but more memory efficient for very long sequences)
                    input_ids = torch.cat([input_ids, next_token.unsqueeze(0)], dim=1)

                # Report progress every 100 bases
                if current_length % 100 == 0:
                    elapsed = time.time() - start_time
                    logger.info(f"Generated {current_length}/{length} bases ({current_length/length*100:.1f}%) - {current_length/elapsed:.1f} bases/sec")

                    if progress_callback:
                        progress_callback(current_length, length, elapsed)

        return generated_sequence[:length]

    def generate_batch(
        self,
        prompts: list[str],
        length: int = 6000,
        temperature: float = 0.8,
        top_k: int = 50
    ) -> list[str]:
        """
        Generate multiple sequences in batch.

        Args:
            prompts: List of starting sequences (can all be the same)
            length: Target length for each sequence
            temperature: Sampling temperature
            top_k: Top-k sampling parameter

        Returns:
            List of generated DNA sequences
        """
        # For now, generate sequentially
        # TODO: Implement true batch generation for efficiency
        return [
            self.generate(prompt, length, temperature, top_k, use_kv_cache=True)
            for prompt in prompts
        ]

    def load_checkpoint(self, checkpoint_path: str) -> None:
        """
        Load fine-tuned model checkpoint.

        Args:
            checkpoint_path: Path to fine-tuned model weights
        """
        if not self._initialized:
            raise RuntimeError("Base model not initialized. Call initialize() first.")

        if getattr(self, '_mock_mode', False):
            logger.warning("Cannot load checkpoint in mock mode")
            return

        try:
            import torch
            checkpoint = torch.load(checkpoint_path, map_location=self.device)

            # Load adapter weights if LoRA/QLoRA
            if 'adapter_model' in checkpoint:
                self.model.load_state_dict(checkpoint['adapter_model'], strict=False)
                logger.info(f"Loaded adapter weights from {checkpoint_path}")
            else:
                # Full model weights
                self.model.load_state_dict(checkpoint)
                logger.info(f"Loaded model weights from {checkpoint_path}")

        except Exception as e:
            logger.error(f"Failed to load checkpoint: {e}")
            raise


# Global singleton instance
evo2_model = Evo2ModelSingleton()
