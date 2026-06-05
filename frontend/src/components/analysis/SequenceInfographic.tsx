'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Activity, PieChart, TrendingUp, Dna } from 'lucide-react'

interface SequenceInfographicProps {
  sequence: string
}

export function SequenceInfographic({ sequence }: SequenceInfographicProps) {
  // Calculate base composition
  const baseComposition = useMemo(() => {
    const counts = { A: 0, C: 0, G: 0, T: 0, N: 0 }
    for (const base of sequence.toUpperCase()) {
      if (base in counts) {
        counts[base as keyof typeof counts]++
      }
    }
    const total = sequence.length
    return {
      A: { count: counts.A, percent: (counts.A / total) * 100 },
      C: { count: counts.C, percent: (counts.C / total) * 100 },
      G: { count: counts.G, percent: (counts.G / total) * 100 },
      T: { count: counts.T, percent: (counts.T / total) * 100 },
    }
  }, [sequence])

  // Calculate GC content in sliding windows
  const gcWindows = useMemo(() => {
    const windowSize = Math.max(100, Math.floor(sequence.length / 50))
    const windows = []
    for (let i = 0; i <= sequence.length - windowSize; i += Math.floor(windowSize / 2)) {
      const window = sequence.substring(i, i + windowSize).toUpperCase()
      const gc = (window.match(/[GC]/g) || []).length
      const gcPercent = (gc / windowSize) * 100
      windows.push({ position: i + windowSize / 2, gc: gcPercent })
    }
    return windows
  }, [sequence])

  // Find ORFs (Open Reading Frames)
  const orfs = useMemo(() => {
    const startCodon = 'ATG'
    const stopCodons = ['TAA', 'TAG', 'TGA']
    const foundOrfs: Array<{ start: number; end: number; length: number; frame: number }> = []

    // Check all 3 reading frames
    for (let frame = 0; frame < 3; frame++) {
      let i = frame
      while (i < sequence.length - 2) {
        // Look for start codon
        if (sequence.substring(i, i + 3).toUpperCase() === startCodon) {
          const start = i
          i += 3

          // Look for stop codon
          while (i < sequence.length - 2) {
            const codon = sequence.substring(i, i + 3).toUpperCase()
            if (stopCodons.includes(codon)) {
              const length = i - start + 3
              if (length >= 300) { // Only keep ORFs >= 100 codons (300 bp)
                foundOrfs.push({ start, end: i + 3, length, frame })
              }
              break
            }
            i += 3
          }
        }
        i += 3
      }
    }

    return foundOrfs.sort((a, b) => b.length - a.length).slice(0, 10) // Top 10 longest
  }, [sequence])

  // Calculate statistics
  const stats = useMemo(() => {
    const gcContent = baseComposition.G.percent + baseComposition.C.percent
    const atContent = baseComposition.A.percent + baseComposition.T.percent
    const gcSkew = (baseComposition.G.count - baseComposition.C.count) /
                   (baseComposition.G.count + baseComposition.C.count)
    const atSkew = (baseComposition.A.count - baseComposition.T.count) /
                   (baseComposition.A.count + baseComposition.T.count)

    // Find homopolymer runs (same base repeated)
    const homopolymers: Array<{ base: string; start: number; length: number }> = []
    let currentBase = sequence[0]
    let currentStart = 0
    let currentLength = 1

    for (let i = 1; i < sequence.length; i++) {
      if (sequence[i].toUpperCase() === currentBase.toUpperCase()) {
        currentLength++
      } else {
        if (currentLength >= 5) {
          homopolymers.push({ base: currentBase, start: currentStart, length: currentLength })
        }
        currentBase = sequence[i]
        currentStart = i
        currentLength = 1
      }
    }
    if (currentLength >= 5) {
      homopolymers.push({ base: currentBase, start: currentStart, length: currentLength })
    }

    return {
      gcContent,
      atContent,
      gcSkew,
      atSkew,
      homopolymers: homopolymers.sort((a, b) => b.length - a.length).slice(0, 5)
    }
  }, [baseComposition, sequence])

  // Calculate GC window stats
  const gcStats = useMemo(() => {
    const gcValues = gcWindows.map(w => w.gc)
    const mean = gcValues.reduce((a, b) => a + b, 0) / gcValues.length
    const variance = gcValues.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / gcValues.length
    const stdDev = Math.sqrt(variance)
    const min = Math.min(...gcValues)
    const max = Math.max(...gcValues)

    return { mean, stdDev, min, max }
  }, [gcWindows])

  return (
    <div className="space-y-6">
      {/* Base Composition Pie Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="w-5 h-5" />
            Base Composition
          </CardTitle>
          <CardDescription>Nucleotide distribution across the entire sequence</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Visual Pie Chart */}
            <div className="flex items-center justify-center">
              <svg viewBox="0 0 200 200" className="w-64 h-64">
                {/* Calculate pie slices */}
                {(() => {
                  const colors = { A: '#10b981', C: '#3b82f6', G: '#f59e0b', T: '#ef4444' }
                  let currentAngle = 0
                  const bases = ['A', 'C', 'G', 'T'] as const

                  return bases.map((base) => {
                    const percent = baseComposition[base].percent
                    const angle = (percent / 100) * 360
                    const startAngle = currentAngle
                    currentAngle += angle

                    // Convert to radians
                    const startRad = (startAngle - 90) * Math.PI / 180
                    const endRad = ((startAngle + angle) - 90) * Math.PI / 180

                    // Calculate arc path
                    const x1 = 100 + 80 * Math.cos(startRad)
                    const y1 = 100 + 80 * Math.sin(startRad)
                    const x2 = 100 + 80 * Math.cos(endRad)
                    const y2 = 100 + 80 * Math.sin(endRad)

                    const largeArc = angle > 180 ? 1 : 0
                    const path = `M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`

                    return (
                      <g key={base}>
                        <path d={path} fill={colors[base]} opacity={0.8} stroke="white" strokeWidth="2" />
                        <text
                          x={100 + 50 * Math.cos((startAngle + angle/2 - 90) * Math.PI / 180)}
                          y={100 + 50 * Math.sin((startAngle + angle/2 - 90) * Math.PI / 180)}
                          textAnchor="middle"
                          fill="white"
                          fontWeight="bold"
                          fontSize="18"
                        >
                          {base}
                        </text>
                      </g>
                    )
                  })
                })()}
              </svg>
            </div>

            {/* Statistics */}
            <div className="space-y-3">
              {(['A', 'C', 'G', 'T'] as const).map((base) => {
                const colors = { A: 'bg-green-500', C: 'bg-blue-500', G: 'bg-amber-500', T: 'bg-red-500' }
                return (
                  <div key={base} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded ${colors[base]}`} />
                      <span className="font-semibold">{base}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm">
                        {baseComposition[base].count.toLocaleString()} ({baseComposition[base].percent.toFixed(2)}%)
                      </div>
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={colors[base]}
                          style={{ width: `${baseComposition[base].percent}%`, height: '100%' }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}

              <div className="pt-3 mt-3 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">GC Skew:</span>
                  <span className="font-mono">{stats.gcSkew.toFixed(4)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">AT Skew:</span>
                  <span className="font-mono">{stats.atSkew.toFixed(4)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* GC Content Along Sequence */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            GC Content Distribution
          </CardTitle>
          <CardDescription>
            GC% in sliding windows along the sequence (window size: {Math.max(100, Math.floor(sequence.length / 50))} bp)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* GC Content Graph */}
            <svg viewBox="0 0 800 200" className="w-full h-48 border rounded">
              {/* Background and grid */}
              <rect x="0" y="0" width="800" height="200" fill="#f8fafc" />
              {[0, 25, 50, 75, 100].map(y => (
                <g key={y}>
                  <line
                    x1="50"
                    y1={180 - y * 1.3}
                    x2="750"
                    y2={180 - y * 1.3}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text x="30" y={185 - y * 1.3} fontSize="10" fill="#64748b">
                    {y}%
                  </text>
                </g>
              ))}

              {/* GC content line */}
              <polyline
                points={gcWindows.map((w, i) => {
                  const x = 50 + (i / gcWindows.length) * 700
                  const y = 180 - w.gc * 1.3
                  return `${x},${y}`
                }).join(' ')}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
              />

              {/* Mean line */}
              <line
                x1="50"
                y1={180 - gcStats.mean * 1.3}
                x2="750"
                y2={180 - gcStats.mean * 1.3}
                stroke="#ef4444"
                strokeWidth="1"
                strokeDasharray="5,5"
              />

              {/* X-axis label */}
              <text x="400" y="198" fontSize="12" fill="#64748b" textAnchor="middle">
                Position (bp)
              </text>
            </svg>

            {/* Statistics */}
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-slate-50 p-3 rounded">
                <div className="text-xs text-muted-foreground">Mean</div>
                <div className="font-semibold text-blue-600">{gcStats.mean.toFixed(2)}%</div>
              </div>
              <div className="bg-slate-50 p-3 rounded">
                <div className="text-xs text-muted-foreground">Std Dev</div>
                <div className="font-semibold">{gcStats.stdDev.toFixed(2)}%</div>
              </div>
              <div className="bg-slate-50 p-3 rounded">
                <div className="text-xs text-muted-foreground">Min</div>
                <div className="font-semibold text-green-600">{gcStats.min.toFixed(2)}%</div>
              </div>
              <div className="bg-slate-50 p-3 rounded">
                <div className="text-xs text-muted-foreground">Max</div>
                <div className="font-semibold text-red-600">{gcStats.max.toFixed(2)}%</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ORF Detection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Open Reading Frames (ORFs)
          </CardTitle>
          <CardDescription>
            Detected ORFs (≥300 bp) in all three reading frames
          </CardDescription>
        </CardHeader>
        <CardContent>
          {orfs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No ORFs ≥300 bp detected
            </div>
          ) : (
            <div className="space-y-3">
              {orfs.map((orf, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded">
                  <Badge variant="outline" className="font-mono">
                    Frame +{orf.frame + 1}
                  </Badge>
                  <div className="flex-1">
                    <div className="text-sm font-medium">
                      Position: {orf.start.toLocaleString()} - {orf.end.toLocaleString()}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Length: {orf.length} bp ({Math.floor(orf.length / 3)} codons)
                    </div>
                  </div>
                  <div className="w-48 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(orf.length / sequence.length) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sequence Features */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="w-5 h-5" />
            Sequence Features
          </CardTitle>
          <CardDescription>Notable patterns and characteristics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Homopolymer Runs */}
            <div>
              <h4 className="font-semibold mb-2">Homopolymer Runs (≥5 bp)</h4>
              {stats.homopolymers.length === 0 ? (
                <p className="text-sm text-muted-foreground">No significant homopolymer runs detected</p>
              ) : (
                <div className="space-y-2">
                  {stats.homopolymers.map((hp, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                      <span className="font-mono">
                        {hp.base.repeat(Math.min(hp.length, 20))}{hp.length > 20 ? '...' : ''}
                      </span>
                      <div className="text-right">
                        <div className="font-medium">{hp.length} bp</div>
                        <div className="text-xs text-muted-foreground">Position {hp.start.toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Additional Statistics */}
            <div>
              <h4 className="font-semibold mb-2">Summary Statistics</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded">
                  <div className="text-xs text-muted-foreground">Total ORFs Detected</div>
                  <div className="text-xl font-bold text-primary">{orfs.length}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded">
                  <div className="text-xs text-muted-foreground">Longest ORF</div>
                  <div className="text-xl font-bold text-primary">
                    {orfs.length > 0 ? `${orfs[0].length} bp` : 'N/A'}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded">
                  <div className="text-xs text-muted-foreground">GC Variability</div>
                  <div className="text-xl font-bold text-primary">{gcStats.stdDev.toFixed(2)}%</div>
                </div>
                <div className="p-3 bg-slate-50 rounded">
                  <div className="text-xs text-muted-foreground">Homopolymer Runs</div>
                  <div className="text-xl font-bold text-primary">{stats.homopolymers.length}</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
