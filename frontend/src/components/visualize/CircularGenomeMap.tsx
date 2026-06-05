'use client'

import { useMemo } from 'react'

interface CircularGenomeMapProps {
  sequence: string
  showLabels?: boolean
  showGCContent?: boolean
  showGCSkew?: boolean
}

interface ORF {
  start: number
  end: number
  length: number
  frame: number
  strand: '+' | '-'
}

export function CircularGenomeMap({
  sequence,
  showLabels = true,
  showGCContent = true,
  showGCSkew = true
}: CircularGenomeMapProps) {
  const svgSize = 800
  const centerX = svgSize / 2
  const centerY = svgSize / 2

  // Calculate ORFs
  const orfs = useMemo(() => {
    const startCodon = 'ATG'
    const stopCodons = ['TAA', 'TAG', 'TGA']
    const foundOrfs: ORF[] = []
    const upperSeq = sequence.toUpperCase()

    // Forward strand
    for (let frame = 0; frame < 3; frame++) {
      let i = frame
      while (i < upperSeq.length - 2) {
        if (upperSeq.substring(i, i + 3) === startCodon) {
          const start = i
          i += 3
          while (i < upperSeq.length - 2) {
            const codon = upperSeq.substring(i, i + 3)
            if (stopCodons.includes(codon)) {
              const length = i - start + 3
              if (length >= 150) { // Min 50 codons
                foundOrfs.push({ start, end: i + 3, length, frame, strand: '+' })
              }
              break
            }
            i += 3
          }
        }
        i += 3
      }
    }

    // Reverse complement
    const complement: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' }
    const revComp = upperSeq
      .split('')
      .reverse()
      .map(b => complement[b] || b)
      .join('')

    for (let frame = 0; frame < 3; frame++) {
      let i = frame
      while (i < revComp.length - 2) {
        if (revComp.substring(i, i + 3) === startCodon) {
          const start = i
          i += 3
          while (i < revComp.length - 2) {
            const codon = revComp.substring(i, i + 3)
            if (stopCodons.includes(codon)) {
              const length = i - start + 3
              if (length >= 150) {
                // Convert to original sequence coordinates
                const origEnd = revComp.length - start
                const origStart = revComp.length - (i + 3)
                foundOrfs.push({
                  start: origStart,
                  end: origEnd,
                  length,
                  frame,
                  strand: '-'
                })
              }
              break
            }
            i += 3
          }
        }
        i += 3
      }
    }

    return foundOrfs.sort((a, b) => b.length - a.length).slice(0, 20)
  }, [sequence])

  // Calculate GC content in windows
  const gcWindows = useMemo(() => {
    const windowSize = Math.max(50, Math.floor(sequence.length / 200))
    const windows = []

    for (let i = 0; i < sequence.length; i += windowSize) {
      const window = sequence.substring(i, Math.min(i + windowSize, sequence.length)).toUpperCase()
      const g = (window.match(/G/g) || []).length
      const c = (window.match(/C/g) || []).length
      const gcPercent = ((g + c) / window.length) * 100
      const gcSkew = g + c > 0 ? (g - c) / (g + c) : 0

      windows.push({
        position: i + windowSize / 2,
        gc: gcPercent,
        skew: gcSkew
      })
    }

    return windows
  }, [sequence])

  // Helper to convert position to angle (in degrees)
  const posToAngle = (pos: number) => {
    return (pos / sequence.length) * 360 - 90 // Start at top
  }

  // Helper to get point on circle
  const polarToCartesian = (angle: number, radius: number) => {
    const rad = (angle * Math.PI) / 180
    return {
      x: centerX + radius * Math.cos(rad),
      y: centerY + radius * Math.sin(rad)
    }
  }

  // Draw arc path
  const describeArc = (startAngle: number, endAngle: number, innerRadius: number, outerRadius: number) => {
    const start = polarToCartesian(startAngle, outerRadius)
    const end = polarToCartesian(endAngle, outerRadius)
    const innerStart = polarToCartesian(startAngle, innerRadius)
    const innerEnd = polarToCartesian(endAngle, innerRadius)

    const largeArc = endAngle - startAngle > 180 ? 1 : 0

    return [
      `M ${start.x} ${start.y}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
      `L ${innerEnd.x} ${innerEnd.y}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
      'Z'
    ].join(' ')
  }

  // Radii for different tracks
  const baseRadius = 340
  const forwardORFRadius = { inner: 280, outer: 310 }
  const reverseORFRadius = { inner: 240, outer: 270 }
  const gcContentRadius = { inner: 200, outer: 230 }
  const gcSkewRadius = { inner: 160, outer: 190 }
  const labelRadius = 350

  return (
    <div className="flex justify-center">
      <svg
        id="circular-genome-map"
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        className="w-full max-w-4xl"
        style={{ background: 'white' }}
      >
        {/* Background circle */}
        <circle cx={centerX} cy={centerY} r={baseRadius} fill="none" stroke="#e5e7eb" strokeWidth="1" />

        {/* Position markers */}
        {[0, 1000, 2000, 3000, 4000, 5000].filter(p => p < sequence.length).map((pos) => {
          const angle = posToAngle(pos)
          const point = polarToCartesian(angle, baseRadius)
          const labelPoint = polarToCartesian(angle, baseRadius + 20)

          return (
            <g key={`marker-${pos}`}>
              <line
                x1={point.x}
                y1={point.y}
                x2={labelPoint.x}
                y2={labelPoint.y}
                stroke="#9ca3af"
                strokeWidth="1"
              />
              <text
                x={polarToCartesian(angle, baseRadius + 35).x}
                y={polarToCartesian(angle, baseRadius + 35).y}
                textAnchor="middle"
                fontSize="11"
                fill="#6b7280"
                dominantBaseline="middle"
              >
                {(pos / 1000).toFixed(0)}kb
              </text>
            </g>
          )
        })}

        {/* Forward strand ORFs */}
        {orfs
          .filter(orf => orf.strand === '+')
          .map((orf, idx) => {
            const startAngle = posToAngle(orf.start)
            const endAngle = posToAngle(orf.end)
            const path = describeArc(startAngle, endAngle, forwardORFRadius.inner, forwardORFRadius.outer)

            const midAngle = (startAngle + endAngle) / 2
            const labelPoint = polarToCartesian(midAngle, labelRadius)

            return (
              <g key={`fwd-orf-${idx}`}>
                <path d={path} fill="#3b82f6" opacity="0.8" stroke="white" strokeWidth="0.5" />
                {showLabels && orf.length >= 300 && (
                  <text
                    x={labelPoint.x}
                    y={labelPoint.y}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#1e40af"
                    fontWeight="500"
                  >
                    {Math.floor(orf.length / 3)}aa
                  </text>
                )}
              </g>
            )
          })}

        {/* Reverse strand ORFs */}
        {orfs
          .filter(orf => orf.strand === '-')
          .map((orf, idx) => {
            const startAngle = posToAngle(orf.start)
            const endAngle = posToAngle(orf.end)
            const path = describeArc(startAngle, endAngle, reverseORFRadius.inner, reverseORFRadius.outer)

            const midAngle = (startAngle + endAngle) / 2
            const labelPoint = polarToCartesian(midAngle, labelRadius - 70)

            return (
              <g key={`rev-orf-${idx}`}>
                <path d={path} fill="#f97316" opacity="0.8" stroke="white" strokeWidth="0.5" />
                {showLabels && orf.length >= 300 && (
                  <text
                    x={labelPoint.x}
                    y={labelPoint.y}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#c2410c"
                    fontWeight="500"
                  >
                    {Math.floor(orf.length / 3)}aa
                  </text>
                )}
              </g>
            )
          })}

        {/* GC Content track */}
        {showGCContent &&
          gcWindows.map((window, idx) => {
            const nextWindow = gcWindows[idx + 1] || gcWindows[0]
            const startAngle = posToAngle(window.position)
            const endAngle = posToAngle(nextWindow.position)

            const color = window.gc > 50 ? '#10b981' : '#ef4444'
            const opacity = Math.abs(window.gc - 50) / 50 + 0.3

            const path = describeArc(startAngle, endAngle, gcContentRadius.inner, gcContentRadius.outer)

            return <path key={`gc-${idx}`} d={path} fill={color} opacity={opacity} />
          })}

        {/* GC Skew track */}
        {showGCSkew &&
          gcWindows.map((window, idx) => {
            const nextWindow = gcWindows[idx + 1] || gcWindows[0]
            const startAngle = posToAngle(window.position)
            const endAngle = posToAngle(nextWindow.position)

            const skewRadius = gcSkewRadius.inner + (gcSkewRadius.outer - gcSkewRadius.inner) * ((window.skew + 1) / 2)
            const midAngle = (startAngle + endAngle) / 2
            const point = polarToCartesian(midAngle, skewRadius)

            if (idx === 0) return null

            const prevWindow = gcWindows[idx - 1]
            const prevSkewRadius = gcSkewRadius.inner + (gcSkewRadius.outer - gcSkewRadius.inner) * ((prevWindow.skew + 1) / 2)
            const prevAngle = posToAngle(prevWindow.position)
            const prevPoint = polarToCartesian(prevAngle, prevSkewRadius)

            return (
              <line
                key={`skew-${idx}`}
                x1={prevPoint.x}
                y1={prevPoint.y}
                x2={point.x}
                y2={point.y}
                stroke="#a855f7"
                strokeWidth="1.5"
                opacity="0.7"
              />
            )
          })}

        {/* Center circle with info */}
        <circle cx={centerX} cy={centerY} r={140} fill="#f8fafc" stroke="#e5e7eb" strokeWidth="1" />
        <circle cx={centerX} cy={centerY} r={gcSkewRadius.inner} fill="none" stroke="#e5e7eb" strokeWidth="1" />

        {/* Center text */}
        <text x={centerX} y={centerY - 30} textAnchor="middle" fontSize="16" fontWeight="bold" fill="#1e293b">
          {sequence.length.toLocaleString()} bp
        </text>
        <text x={centerX} y={centerY - 5} textAnchor="middle" fontSize="13" fill="#64748b">
          {orfs.length} ORFs detected
        </text>
        <text x={centerX} y={centerY + 20} textAnchor="middle" fontSize="12" fill="#64748b">
          GC: {((sequence.match(/[GC]/gi) || []).length / sequence.length * 100).toFixed(1)}%
        </text>

        {/* Track labels */}
        <text x={20} y={centerY - forwardORFRadius.inner + centerY - 10} fontSize="11" fill="#3b82f6" fontWeight="600">
          Forward ORFs (+)
        </text>
        <text x={20} y={centerY - reverseORFRadius.inner + centerY - 10} fontSize="11" fill="#f97316" fontWeight="600">
          Reverse ORFs (-)
        </text>
        {showGCContent && (
          <text x={20} y={centerY - gcContentRadius.inner + centerY - 10} fontSize="11" fill="#10b981" fontWeight="600">
            GC Content
          </text>
        )}
        {showGCSkew && (
          <text x={20} y={centerY - gcSkewRadius.inner + centerY - 10} fontSize="11" fill="#a855f7" fontWeight="600">
            GC Skew
          </text>
        )}
      </svg>
    </div>
  )
}
