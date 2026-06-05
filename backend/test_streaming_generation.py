#!/usr/bin/env python3
"""
Test script for streaming generation with real-time progress.

Usage:
    python test_streaming_generation.py
"""
import requests
import json
import sys

def test_streaming_generation():
    """Test the SSE streaming endpoint for Tutorial 8."""

    # Tutorial 8 parameters
    url = "http://localhost:5536/api/generate/stream"
    payload = {
        "prompt": "ATGAACGAAAATCTGTTCGCTTCATTCATTGCCCCCACAATCCTAG",  # ATP synthase
        "length": 6000,  # Tutorial 8 generates 6kb
        "temperature": 0.85,
        "top_k": 50,
        "num_sequences": 1
    }

    print("=" * 70)
    print("Tutorial 8: Prokaryotic Genome Design - Real-time Progress")
    print("=" * 70)
    print(f"Prompt: {payload['prompt'][:30]}...")
    print(f"Target length: {payload['length']} bp")
    print(f"Temperature: {payload['temperature']}")
    print("-" * 70)

    try:
        # Stream the response
        with requests.post(url, json=payload, stream=True, timeout=600) as response:
            response.raise_for_status()

            for line in response.iter_lines():
                if not line:
                    continue

                line = line.decode('utf-8')

                # Parse SSE format
                if line.startswith('event:'):
                    event_type = line.split(':', 1)[1].strip()
                elif line.startswith('data:'):
                    data = json.loads(line.split(':', 1)[1].strip())

                    if event_type == 'progress':
                        # Display progress bar
                        current = data['current']
                        total = data['total']
                        percent = data['percent']
                        speed = data['speed']
                        eta = data['eta_seconds']

                        # Create progress bar
                        bar_length = 40
                        filled = int(bar_length * percent / 100)
                        bar = '█' * filled + '░' * (bar_length - filled)

                        # Display progress
                        print(f"\r[{bar}] {percent}% | {current}/{total} bp | "
                              f"{speed:.1f} bp/s | ETA: {eta:.0f}s",
                              end='', flush=True)

                    elif event_type == 'complete':
                        print("\n" + "-" * 70)
                        print("✓ Generation complete!")
                        print(f"  Length: {data['length']} bp")
                        print(f"  Time: {data['generation_time_ms']/1000:.1f} seconds")
                        print(f"  First 100 bp: {data['sequence'][:100]}...")
                        print("=" * 70)
                        return data

                    elif event_type == 'error':
                        print(f"\n✗ Error: {data['message']}")
                        sys.exit(1)

    except KeyboardInterrupt:
        print("\n\nGeneration cancelled by user")
        sys.exit(0)
    except Exception as e:
        print(f"\n✗ Failed to connect: {e}")
        sys.exit(1)


if __name__ == "__main__":
    test_streaming_generation()
