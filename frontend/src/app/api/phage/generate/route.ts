import { NextRequest, NextResponse } from 'next/server'

// Nucleotide bases
const BASES = ['A', 'C', 'G', 'T']

// Generate a random DNA sequence
function generateRandomSequence(length: number, gcBias: number = 0.5): string {
  let sequence = ''
  for (let i = 0; i < length; i++) {
    const rand = Math.random()
    if (rand < gcBias / 2) {
      sequence += 'G'
    } else if (rand < gcBias) {
      sequence += 'C'
    } else if (rand < (1 + gcBias) / 2) {
      sequence += 'A'
    } else {
      sequence += 'T'
    }
  }
  return sequence
}

// Calculate GC content
function calculateGC(sequence: string): number {
  const gc = sequence.split('').filter(b => b === 'G' || b === 'C').length
  return (gc / sequence.length) * 100
}

// Simulate gene prediction
function predictGenes(length: number, temperature: number): number {
  // Base count around 11 genes for ΦX174
  const base = 11
  const variance = Math.floor((Math.random() - 0.5) * 2 * temperature * 3)
  return Math.max(7, Math.min(13, base + variance))
}

// Simulate quality checks
function checkQuality(sequence: string, predictedGenes: number): boolean {
  const length = sequence.length
  const gc = calculateGC(sequence)

  return (
    length >= 4000 && length <= 6000 &&
    gc >= 30 && gc <= 65 &&
    predictedGenes >= 7
  )
}

// Simulate tropism check
function checkTropism(temperature: number): { passed: boolean; spikeIdentity: number } {
  // Lower temperature = higher spike similarity
  const baseSimilarity = 85
  const variance = (Math.random() - 0.5) * temperature * 40
  const spikeIdentity = Math.max(40, Math.min(100, baseSimilarity - variance))

  return {
    passed: spikeIdentity >= 60,
    spikeIdentity,
  }
}

// Simulate diversity check
function checkDiversity(temperature: number): { passed: boolean; aai: number; noveltyScore: number } {
  // Higher temperature = more diversity
  const baseAAI = 92
  const variance = temperature * 10
  const aai = Math.max(60, Math.min(98, baseAAI - variance + (Math.random() - 0.5) * 5))

  const noveltyScore = 100 - aai

  return {
    passed: aai < 95,
    aai,
    noveltyScore,
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      prompt = 'GAGTTT',
      temperature = 0.8,
      numSequences = 1,
      constraints = {
        qualityControl: true,
        tropismFilter: true,
        diversityFilter: true,
      },
    } = body

    // Simulate generation delay
    const startTime = Date.now()
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1500))

    const sequences = []

    for (let i = 0; i < Math.min(numSequences, 10); i++) {
      // Generate genome length around ΦX174 (5386 bp) with some variance
      const baseLength = 5386
      const lengthVariance = Math.floor((Math.random() - 0.5) * temperature * 600)
      const length = baseLength + lengthVariance

      // Generate sequence starting with the prompt
      const gcBias = 0.44 + (Math.random() - 0.5) * 0.1 // Around 44% GC
      let sequence = prompt + generateRandomSequence(length - prompt.length, gcBias)

      const predictedGenes = predictGenes(length, temperature)
      const qualityPassed = constraints.qualityControl
        ? checkQuality(sequence, predictedGenes)
        : true

      const tropismCheck = checkTropism(temperature)
      const tropismPassed = constraints.tropismFilter
        ? tropismCheck.passed
        : true

      const diversityCheck = checkDiversity(temperature)
      const diversityPassed = constraints.diversityFilter
        ? diversityCheck.passed
        : true

      sequences.push({
        id: `SIM${Date.now()}${i}`,
        sequence,
        length,
        gcContent: calculateGC(sequence),
        qualityPassed,
        tropismPassed,
        diversityPassed,
        predictedGenes,
        spikeIdentity: tropismCheck.spikeIdentity,
        noveltyScore: diversityCheck.noveltyScore,
        avgAminoAcidIdentity: diversityCheck.aai,
      })
    }

    // Sort by overall quality (prioritize sequences that pass all filters)
    sequences.sort((a, b) => {
      const scoreA = (a.qualityPassed ? 1 : 0) + (a.tropismPassed ? 1 : 0) + (a.diversityPassed ? 1 : 0)
      const scoreB = (b.qualityPassed ? 1 : 0) + (b.tropismPassed ? 1 : 0) + (b.diversityPassed ? 1 : 0)
      if (scoreB !== scoreA) return scoreB - scoreA
      return b.noveltyScore - a.noveltyScore
    })

    const generationTime = (Date.now() - startTime) / 1000

    return NextResponse.json({
      sequences,
      generationTime,
      model: 'EVO2-7B-Microviridae-SFT (Simulated)',
      note: 'This is an educational simulation. Real EVO2 inference requires access to the Arc Institute API.',
    })
  } catch (error) {
    console.error('Phage generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate phage sequences' },
      { status: 500 }
    )
  }
}
