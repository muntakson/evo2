'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Info } from 'lucide-react'
import Link from 'next/link'
import { PhageDesignInterface } from '@/components/phage/PhageDesignInterface'
import { GenomeVisualization } from '@/components/phage/GenomeVisualization'

export default function PhageDemoPage() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="mb-8 text-center">
        <Badge variant="secondary" className="mb-4">
          Educational Simulation | 교육용 시뮬레이션
        </Badge>
        <h1 className="text-4xl font-bold flex items-center justify-center gap-3 mb-4">
          <Sparkles className="w-10 h-10 text-yellow-500" />
          Phage Genome Designer Demo
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Try designing bacteriophage genomes using EVO2-inspired generation
        </p>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          EVO2 기반 박테리오파지 유전체 디자인 체험
        </p>
      </div>

      {/* Info Card */}
      <Card className="mb-6 bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-blue-600" />
            About This Demo | 이 데모에 대하여
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>
            <strong>English:</strong> This is an educational simulation that demonstrates the phage design process.
            It generates random DNA sequences with realistic properties based on your parameters.
            Actual EVO2 model inference requires the Arc Institute API and significant computational resources.
          </p>
          <p>
            <strong>한국어:</strong> 이것은 파지 디자인 프로세스를 시연하는 교육용 시뮬레이션입니다.
            매개변수를 기반으로 현실적인 속성을 가진 무작위 DNA 서열을 생성합니다.
            실제 EVO2 모델 추론은 Arc Institute API와 상당한 컴퓨팅 리소스가 필요합니다.
          </p>

          <div className="mt-4 p-3 bg-white rounded border border-blue-300">
            <h4 className="font-semibold mb-2">Example Parameters | 예제 매개변수:</h4>
            <ul className="text-sm space-y-1">
              <li>• Prompt: <code className="bg-gray-100 px-2 py-1 rounded">GAGTTT</code> (first 6 nucleotides from ΦX174)</li>
              <li>• Temperature: <code className="bg-gray-100 px-2 py-1 rounded">0.8</code> (balanced novelty)</li>
              <li>• Sequences: <code className="bg-gray-100 px-2 py-1 rounded">1-10</code> (generate multiple candidates)</li>
              <li>• All filters enabled for best quality</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* ΦX174 Genome Visualization */}
      <div className="mb-6">
        <GenomeVisualization />
      </div>

      {/* Design Interface */}
      <PhageDesignInterface />

      {/* Back to Tutorial */}
      <div className="mt-8 text-center">
        <Link
          href="/phage-tutorial"
          className="text-primary hover:underline"
        >
          ← Back to Phage Design Tutorial
        </Link>
      </div>
    </div>
  )
}
