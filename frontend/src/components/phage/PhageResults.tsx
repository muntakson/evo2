'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Dna,
  Target,
  Sparkles,
  BarChart3,
} from 'lucide-react'

interface PhageResultsProps {
  results: {
    sequences: Array<{
      id: string
      sequence: string
      length: number
      gcContent: number
      qualityPassed: boolean
      tropismPassed: boolean
      diversityPassed: boolean
      predictedGenes: number
      spikeIdentity: number
      noveltyScore: number
      avgAminoAcidIdentity: number
    }>
    generationTime: number
  }
}

export function PhageResults({ results }: PhageResultsProps) {
  const downloadSequence = (sequence: string, id: string) => {
    const blob = new Blob([`>Evo-Φ-${id}\n${sequence}`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Evo-Phi-${id}.fasta`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getQualityBadge = (passed: boolean) => {
    if (passed) {
      return (
        <Badge className="bg-green-500">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Pass
        </Badge>
      )
    }
    return (
      <Badge variant="destructive">
        <XCircle className="w-3 h-3 mr-1" />
        Fail
      </Badge>
    )
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="space-y-4">
      <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-yellow-500" />
            Generation Results | 생성 결과
          </CardTitle>
          <CardDescription>
            Generated {results.sequences.length} phage genome{results.sequences.length > 1 ? 's' : ''} in {results.generationTime.toFixed(2)}s
          </CardDescription>
        </CardHeader>
      </Card>

      {results.sequences.map((seq, idx) => {
        const overallQuality = (
          (seq.qualityPassed ? 33 : 0) +
          (seq.tropismPassed ? 33 : 0) +
          (seq.diversityPassed ? 34 : 0)
        )

        return (
          <Card key={seq.id} className={idx === 0 ? 'border-2 border-primary' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Dna className="w-5 h-5" />
                  Evo-Φ-{seq.id}
                  {idx === 0 && (
                    <Badge variant="secondary" className="ml-2">
                      Best Candidate
                    </Badge>
                  )}
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadSequence(seq.sequence, seq.id)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download FASTA
                </Button>
              </div>
              <CardDescription>
                Overall Quality Score | 전체 품질 점수: {overallQuality}%
              </CardDescription>
              <Progress value={overallQuality} className="h-2" />
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Basic Statistics */}
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-slate-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-muted-foreground">Length | 길이</div>
                    <div className="text-2xl font-bold">{seq.length.toLocaleString()} bp</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {seq.length >= 4000 && seq.length <= 6000 ? '✓ Within range' : '✗ Out of range'}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-muted-foreground">GC Content</div>
                    <div className="text-2xl font-bold">{seq.gcContent.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {seq.gcContent >= 30 && seq.gcContent <= 65 ? '✓ Optimal range' : '✗ Out of range'}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-muted-foreground">Predicted Genes | 예측 유전자</div>
                    <div className="text-2xl font-bold">{seq.predictedGenes}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {seq.predictedGenes >= 10 && seq.predictedGenes <= 12 ? '✓ Expected count' : '⚠ Unusual count'}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Filter Results */}
              <div className="space-y-2">
                <h4 className="font-bold text-sm">Filter Results | 필터 결과</h4>
                <div className="grid md:grid-cols-3 gap-3">
                  <Card className={seq.qualityPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Quality Control</span>
                        {getQualityBadge(seq.qualityPassed)}
                      </div>
                      <ul className="text-xs space-y-1">
                        <li>Length: {seq.length >= 4000 && seq.length <= 6000 ? '✓' : '✗'}</li>
                        <li>GC: {seq.gcContent >= 30 && seq.gcContent <= 65 ? '✓' : '✗'}</li>
                        <li>Genes: {seq.predictedGenes >= 7 ? '✓' : '✗'}</li>
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className={seq.tropismPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Tropism Filter</span>
                        {getQualityBadge(seq.tropismPassed)}
                      </div>
                      <div className="text-xs space-y-1">
                        <div>Spike Identity:</div>
                        <div className={`font-bold ${getScoreColor(seq.spikeIdentity)}`}>
                          {seq.spikeIdentity.toFixed(1)}%
                        </div>
                        <div className="text-muted-foreground">
                          {seq.spikeIdentity >= 60 ? 'Targets E. coli C' : 'Host uncertain'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className={seq.diversityPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Diversity Filter</span>
                        {getQualityBadge(seq.diversityPassed)}
                      </div>
                      <div className="text-xs space-y-1">
                        <div>Avg AAI:</div>
                        <div className={`font-bold ${getScoreColor(100 - seq.avgAminoAcidIdentity)}`}>
                          {seq.avgAminoAcidIdentity.toFixed(1)}%
                        </div>
                        <div className="text-muted-foreground">
                          {seq.avgAminoAcidIdentity < 95 ? 'Novel design' : 'Similar to natural'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Novelty Metrics */}
              <Card className="bg-purple-50 border-purple-200">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Novelty Metrics | 새로움 지표
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Novelty Score | 새로움 점수</span>
                      <span className="font-bold">{seq.noveltyScore.toFixed(1)}%</span>
                    </div>
                    <Progress value={seq.noveltyScore} className="h-2" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Higher scores indicate more evolutionary distance from natural phages.
                    Scores &gt;93% may represent new species!
                  </p>
                  <p className="text-xs text-muted-foreground">
                    높은 점수는 자연 파지로부터의 진화적 거리가 더 멀다는 것을 나타냅니다.
                    93% 이상의 점수는 새로운 종을 나타낼 수 있습니다!
                  </p>
                </CardContent>
              </Card>

              {/* Sequence Preview */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sequence Preview | 서열 미리보기</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-slate-100 p-3 rounded font-mono text-xs overflow-x-auto break-all">
                    {seq.sequence.substring(0, 200)}
                    {seq.sequence.length > 200 && '...'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Showing first 200 nucleotides of {seq.length} total
                  </p>
                </CardContent>
              </Card>

              {/* Warnings */}
              {!seq.qualityPassed || !seq.tropismPassed || !seq.diversityPassed ? (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold">Design Warning | 디자인 경고</p>
                    <p className="text-muted-foreground mt-1">
                      This genome failed some filters and may not be viable. Consider adjusting parameters
                      or generating more candidates.
                    </p>
                    <p className="text-muted-foreground mt-1">
                      이 유전체는 일부 필터를 통과하지 못했으며 생존 가능하지 않을 수 있습니다.
                      매개변수를 조정하거나 더 많은 후보를 생성하는 것을 고려하세요.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold">Promising Candidate! | 유망한 후보!</p>
                    <p className="text-muted-foreground mt-1">
                      This genome passed all filters and shows promise for experimental validation.
                      The next step would be DNA synthesis and laboratory testing.
                    </p>
                    <p className="text-muted-foreground mt-1">
                      이 유전체는 모든 필터를 통과했으며 실험적 검증을 위한 가능성을 보입니다.
                      다음 단계는 DNA 합성 및 실험실 테스트입니다.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
