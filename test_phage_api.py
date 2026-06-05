#!/usr/bin/env python3
"""
Test script for Phage Genome Designer API

Run this after starting the backend server to verify all endpoints work.
"""
import asyncio
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent / "backend"))

from database import get_db_context
from models.evo2_model import evo2_model
from services.generation import PhageGenerator, PromptBuilder
from services.filtering import FilterPipeline, QualityControlFilters
from services.filtering.orf_predictor import PhageORFPredictor
from services.metrics import SequenceScorer


async def test_database():
    """Test database connection and schema."""
    print("\n=== Testing Database ===")
    try:
        async with get_db_context() as db:
            # Check if phage tables exist
            cursor = await db.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'phage%'"
            )
            tables = await cursor.fetchall()

            print(f"✓ Found {len(tables)} phage tables:")
            for table in tables:
                print(f"  - {table['name']}")

            return True
    except Exception as e:
        print(f"✗ Database test failed: {e}")
        return False


def test_prompt_builder():
    """Test prompt builder."""
    print("\n=== Testing Prompt Builder ===")
    try:
        builder = PromptBuilder()

        # Test different prompt lengths
        for length in [4, 6, 9]:
            prompt = builder.build_prompt(length)
            print(f"  {length}-nt prompt: {prompt}")
            assert len(prompt) == length

        # Test custom prompt
        custom = builder.build_custom_prompt("ATCGATCG")
        assert custom == "ATCGATCG"

        # Test consensus info
        info = builder.get_consensus_info()
        print(f"  Template: {info['name']}, {info['length']} bp")

        print("✓ Prompt builder working")
        return True
    except Exception as e:
        print(f"✗ Prompt builder failed: {e}")
        return False


def test_generation():
    """Test sequence generation (mock mode)."""
    print("\n=== Testing Sequence Generation ===")
    try:
        # Initialize model in mock mode
        if not evo2_model.is_ready:
            evo2_model.initialize()

        generator = PhageGenerator(evo2_model)

        # Generate a few sequences
        print("  Generating 3 test sequences...")
        sequences = generator.generate_candidates(
            num_sequences=3,
            prompt_length=6,
            temperature=0.8,
            target_length=5386,
            batch_size=3
        )

        print(f"  Generated {len(sequences)} sequences:")
        for seq in sequences:
            print(f"    {seq.identifier}: {seq.length} bp, GC={seq.gc_content:.1f}%")

        print("✓ Generation working")
        return True
    except Exception as e:
        print(f"✗ Generation failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_quality_filters():
    """Test quality control filters."""
    print("\n=== Testing Quality Filters ===")
    try:
        filters = QualityControlFilters()

        # Test sequence (mock)
        test_seq = "GAGTTT" + "ATCG" * 1345  # ~5386 bp

        # Check length
        assert filters.check_length(test_seq)
        print(f"  ✓ Length check: {len(test_seq)} bp")

        # Check GC content
        gc = filters.check_gc_content(test_seq)
        print(f"  ✓ GC content: {gc:.1f}%")

        # Check homopolymers
        homopoly = filters.check_homopolymers(test_seq)
        print(f"  ✓ Homopolymer check: max {homopoly['max_homopolymer_length']} bp")

        # Check gene count
        gene_count = filters.estimate_gene_count(test_seq)
        print(f"  ✓ Estimated genes: {gene_count}")

        print("✓ Quality filters working")
        return True
    except Exception as e:
        print(f"✗ Quality filters failed: {e}")
        return False


def test_orf_predictor():
    """Test custom ORF predictor."""
    print("\n=== Testing ORF Predictor ===")
    try:
        predictor = PhageORFPredictor()

        # Test with mock sequence
        test_seq = "ATG" + "AAA" * 100 + "TAA" + "ATG" + "CCC" * 150 + "TAG"

        print("  Predicting ORFs...")
        orfs = predictor.predict_orfs(test_seq)

        print(f"  Found {len(orfs)} ORFs:")
        for orf in orfs[:5]:  # Show first 5
            print(f"    Gene {orf['gene_number']}: {orf['start']}-{orf['end']} "
                  f"({orf['strand']}, {orf['length']} bp)")

        print("✓ ORF predictor working")
        return True
    except Exception as e:
        print(f"✗ ORF predictor failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_filter_pipeline():
    """Test full filtering pipeline."""
    print("\n=== Testing Filter Pipeline ===")
    try:
        pipeline = FilterPipeline()

        # Generate test sequence
        test_seq = "GAGTTT" + "ATCG" * 1345

        result = pipeline.filter_sequence(
            sequence=test_seq,
            sequence_id="TEST001",
            apply_quality=True,
            apply_tropism=True,
            apply_diversity=True
        )

        print(f"  Sequence: {result.sequence_id}")
        print(f"  Quality: {'PASS' if result.passed_quality else 'FAIL'}")
        print(f"  Tropism: {'PASS' if result.passed_tropism else 'FAIL'}")
        print(f"  Diversity: {'PASS' if result.passed_diversity else 'FAIL'}")

        stats = pipeline.get_stats()
        print(f"  Stats: {stats}")

        print("✓ Filter pipeline working")
        return True
    except Exception as e:
        print(f"✗ Filter pipeline failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_sequence_scorer():
    """Test sequence scoring."""
    print("\n=== Testing Sequence Scorer ===")
    try:
        scorer = SequenceScorer(evo2_model)

        test_seq = "GAGTTT" + "ATCG" * 1345

        print("  Calculating metrics...")
        metrics = scorer.calculate_all_metrics(test_seq, calculate_evo_score=False)

        print(f"  K-mer diversity: {metrics['kmer_diversity']:.3f}")
        print(f"  Complexity: {metrics['complexity_score']:.3f}")
        print(f"  Codon bias: {metrics['codon_usage_bias']:.3f}")

        quality = scorer.assess_quality(metrics)
        print(f"  Quality assessment: {quality}")

        print("✓ Sequence scorer working")
        return True
    except Exception as e:
        print(f"✗ Sequence scorer failed: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """Run all tests."""
    print("=" * 60)
    print("Phage Genome Designer - API Test Suite")
    print("=" * 60)

    results = []

    # Run tests
    results.append(("Database", await test_database()))
    results.append(("Prompt Builder", test_prompt_builder()))
    results.append(("Generation", test_generation()))
    results.append(("Quality Filters", test_quality_filters()))
    results.append(("ORF Predictor", test_orf_predictor()))
    results.append(("Filter Pipeline", test_filter_pipeline()))
    results.append(("Sequence Scorer", test_sequence_scorer()))

    # Summary
    print("\n" + "=" * 60)
    print("Test Summary")
    print("=" * 60)

    passed = sum(1 for _, result in results if result)
    total = len(results)

    for name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"  {name:20s} {status}")

    print(f"\nTotal: {passed}/{total} tests passed")

    if passed == total:
        print("\n🎉 All tests passed!")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
