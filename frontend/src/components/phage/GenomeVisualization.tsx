'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Gene {
  name: string
  start: number
  end: number
  color: string
  description: string
}

interface RegulatoryElement {
  name: string
  position: number
  color: string
  type: string
}

export function GenomeVisualization() {
  const [hoveredGene, setHoveredGene] = useState<string | null>(null)

  const genomeLength = 5386
  const radius = 180
  const centerX = 250
  const centerY = 250

  // ΦX174 genes based on the paper
  const genes: Gene[] = [
    { name: 'A', start: 136, end: 3796, color: '#8B5CF6', description: 'DNA replication protein' },
    { name: 'A*', start: 512, end: 1111, color: '#A78BFA', description: 'DNA replication (internal)' },
    { name: 'B', start: 51, end: 221, color: '#3B82F6', description: 'Capsid morphogenesis' },
    { name: 'C', start: 133, end: 393, color: '#60A5FA', description: 'DNA maturation' },
    { name: 'D', start: 390, end: 848, color: '#34D399', description: 'Capsid morphogenesis' },
    { name: 'E', start: 568, end: 843, color: '#F59E0B', description: 'Lysis protein' },
    { name: 'F', start: 1001, end: 2284, color: '#EF4444', description: 'Major capsid protein' },
    { name: 'G', start: 2395, end: 2922, color: '#EC4899', description: 'Spike protein' },
    { name: 'H', start: 2931, end: 3917, color: '#10B981', description: 'Minor capsid protein' },
    { name: 'J', start: 3981, end: 4095, color: '#6366F1', description: 'DNA packaging protein' },
    { name: 'K', start: 4101, end: 4299, color: '#8B5CF6', description: 'Budding protein' },
  ]

  const regulatoryElements: RegulatoryElement[] = [
    { name: 'Promoter A', position: 75, color: '#FCD34D', type: 'promoter' },
    { name: 'Terminator H', position: 3920, color: '#FB923C', type: 'terminator' },
    { name: 'Origin', position: 4305, color: '#F472B6', type: 'origin' },
  ]

  // Convert position to angle (0-360 degrees)
  const positionToAngle = (pos: number) => {
    return (pos / genomeLength) * 360 - 90 // Start at top
  }

  // Convert polar coordinates to cartesian
  const polarToCartesian = (angle: number, r: number) => {
    const rad = (angle * Math.PI) / 180
    return {
      x: centerX + r * Math.cos(rad),
      y: centerY + r * Math.sin(rad),
    }
  }

  // Create arc path for a gene
  const describeArc = (start: number, end: number, r: number) => {
    const startAngle = positionToAngle(start)
    const endAngle = positionToAngle(end)

    const startPos = polarToCartesian(startAngle, r)
    const endPos = polarToCartesian(endAngle, r)

    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1

    return `M ${startPos.x} ${startPos.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${endPos.x} ${endPos.y}`
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center">
          ΦX174 Genome Architecture | ΦX174 유전체 구조
        </CardTitle>
        <p className="text-sm text-center text-muted-foreground">
          5,386 bp circular genome with 11 genes | 11개의 유전자를 가진 5,386 bp 원형 유전체
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* SVG Visualization */}
          <div className="flex-1">
            <svg viewBox="0 0 500 500" className="w-full max-w-md mx-auto">
              {/* Genome circle background */}
              <circle
                cx={centerX}
                cy={centerY}
                r={radius}
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="40"
              />

              {/* Genes */}
              {genes.map((gene) => (
                <g key={gene.name}>
                  <path
                    d={describeArc(gene.start, gene.end, radius)}
                    fill="none"
                    stroke={gene.color}
                    strokeWidth="42"
                    opacity={hoveredGene === gene.name ? 1 : 0.8}
                    onMouseEnter={() => setHoveredGene(gene.name)}
                    onMouseLeave={() => setHoveredGene(null)}
                    className="cursor-pointer transition-opacity"
                  />

                  {/* Gene label */}
                  <text
                    {...polarToCartesian(
                      positionToAngle((gene.start + gene.end) / 2),
                      radius + (gene.name.length > 1 ? 70 : 60)
                    )}
                    textAnchor="middle"
                    className="text-xs font-bold"
                    fill={gene.color}
                  >
                    {gene.name}
                  </text>
                </g>
              ))}

              {/* Regulatory elements */}
              {regulatoryElements.map((elem) => (
                <g key={elem.name}>
                  <circle
                    {...polarToCartesian(positionToAngle(elem.position), radius - 50)}
                    r="6"
                    fill={elem.color}
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <line
                    {...polarToCartesian(positionToAngle(elem.position), radius - 50)}
                    {...polarToCartesian(positionToAngle(elem.position), radius - 80)}
                    stroke={elem.color}
                    strokeWidth="2"
                  />
                </g>
              ))}

              {/* Center circle with info */}
              <circle
                cx={centerX}
                cy={centerY}
                r={100}
                fill="#F3F4F6"
                stroke="#9CA3AF"
                strokeWidth="2"
              />
              <text
                x={centerX}
                y={centerY - 20}
                textAnchor="middle"
                className="text-xl font-bold"
                fill="#1F2937"
              >
                ΦX174
              </text>
              <text
                x={centerX}
                y={centerY + 5}
                textAnchor="middle"
                className="text-sm"
                fill="#6B7280"
              >
                Microviridae
              </text>
              <text
                x={centerX}
                y={centerY + 25}
                textAnchor="middle"
                className="text-xs"
                fill="#6B7280"
              >
                5,386 bp
              </text>
              <text
                x={centerX}
                y={centerY + 42}
                textAnchor="middle"
                className="text-xs"
                fill="#6B7280"
              >
                11 genes
              </text>
            </svg>
          </div>

          {/* Legend */}
          <div className="lg:w-80 space-y-4">
            <div>
              <h4 className="font-bold mb-2">Structural Genes | 구조 유전자</h4>
              <div className="space-y-1 text-sm">
                {genes.filter(g => ['F', 'G', 'H', 'J'].includes(g.name)).map((gene) => (
                  <div
                    key={gene.name}
                    className="flex items-center gap-2 p-2 rounded hover:bg-slate-50 cursor-pointer transition-colors"
                    onMouseEnter={() => setHoveredGene(gene.name)}
                    onMouseLeave={() => setHoveredGene(null)}
                  >
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: gene.color }}
                    />
                    <div>
                      <span className="font-bold">{gene.name}:</span> {gene.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-bold mb-2">Non-structural Genes | 비구조 유전자</h4>
              <div className="space-y-1 text-sm">
                {genes.filter(g => !['F', 'G', 'H', 'J'].includes(g.name)).map((gene) => (
                  <div
                    key={gene.name}
                    className="flex items-center gap-2 p-2 rounded hover:bg-slate-50 cursor-pointer transition-colors"
                    onMouseEnter={() => setHoveredGene(gene.name)}
                    onMouseLeave={() => setHoveredGene(null)}
                  >
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: gene.color }}
                    />
                    <div>
                      <span className="font-bold">{gene.name}:</span> {gene.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-bold mb-2">Regulatory Elements | 조절 요소</h4>
              <div className="space-y-1 text-sm">
                {regulatoryElements.map((elem) => (
                  <div
                    key={elem.name}
                    className="flex items-center gap-2 p-2 rounded"
                  >
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: elem.color }}
                    />
                    <div>{elem.name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Info box when hovering */}
        {hoveredGene && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-bold">Gene {hoveredGene}</h4>
            <p className="text-sm mt-1">
              {genes.find(g => g.name === hoveredGene)?.description}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Position: {genes.find(g => g.name === hoveredGene)?.start} - {genes.find(g => g.name === hoveredGene)?.end} bp
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
