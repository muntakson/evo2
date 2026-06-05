'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Loader2, Sparkles, Download, RefreshCw } from 'lucide-react'
import { PhageResults } from './PhageResults'

interface DesignConstraints {
  qualityControl: boolean
  tropismFilter: boolean
  diversityFilter: boolean
}

interface GenerationParams {
  prompt: string
  promptLength: number
  temperature: number
  numSequences: number
  constraints: DesignConstraints
}

export function PhageDesignInterface() {
  const [params, setParams] = useState<GenerationParams>({
    prompt: 'GAGTTT',
    promptLength: 6,
    temperature: 0.8,
    numSequences: 1,
    constraints: {
      qualityControl: true,
      tropismFilter: true,
      diversityFilter: true,
    },
  })

  const [isGenerating, setIsGenerating] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError(null)
    setResults(null)

    try {
      const response = await fetch('/api/phage/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      })

      if (!response.ok) {
        throw new Error('Generation failed')
      }

      const data = await response.json()
      setResults(data)
    } catch (err) {
      setError('Failed to generate phage. This is a simulation - actual EVO2 inference requires significant computational resources.')
    } finally {
      setIsGenerating(false)
    }
  }

  const updateConstraint = (key: keyof DesignConstraints, value: boolean) => {
    setParams({
      ...params,
      constraints: {
        ...params.constraints,
        [key]: value,
      },
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-yellow-500" />
            Phage Design Parameters | 파지 디자인 매개변수
          </CardTitle>
          <CardDescription>
            Configure parameters for EVO2 phage genome generation
          </CardDescription>
          <CardDescription>
            EVO2 파지 유전체 생성을 위한 매개변수 구성
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Prompt Input */}
          <div className="space-y-2">
            <Label htmlFor="prompt">
              Prompt Sequence | 프롬프트 서열
              <Badge variant="secondary" className="ml-2">
                {params.prompt.length} nt
              </Badge>
            </Label>
            <Input
              id="prompt"
              value={params.prompt}
              onChange={(e) => {
                const value = e.target.value.toUpperCase().replace(/[^ACGT]/g, '')
                setParams({ ...params, prompt: value, promptLength: value.length })
              }}
              placeholder="GAGTTT"
              className="font-mono text-lg"
              maxLength={20}
            />
            <p className="text-sm text-muted-foreground">
              First nucleotides from ΦX174 consensus (4-9 recommended)
            </p>
            <p className="text-sm text-muted-foreground">
              ΦX174 합의 서열의 첫 뉴클레오티드 (4-9개 권장)
            </p>
          </div>

          {/* Temperature Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>
                Temperature | 온도
                <Badge variant="secondary" className="ml-2">
                  {params.temperature.toFixed(2)}
                </Badge>
              </Label>
              <span className="text-sm text-muted-foreground">
                Randomness: {params.temperature < 0.75 ? 'Low' : params.temperature > 0.85 ? 'High' : 'Medium'}
              </span>
            </div>
            <Slider
              value={[params.temperature]}
              onValueChange={(value) => setParams({ ...params, temperature: value[0] })}
              min={0.5}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0.5 (Conservative)</span>
              <span>0.8 (Balanced)</span>
              <span>1.0 (Creative)</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Higher temperature = more diverse but riskier designs
            </p>
            <p className="text-sm text-muted-foreground">
              높은 온도 = 더 다양하지만 위험한 디자인
            </p>
          </div>

          {/* Number of Sequences */}
          <div className="space-y-2">
            <Label htmlFor="numSequences">
              Number of Sequences to Generate | 생성할 서열 수
            </Label>
            <Input
              id="numSequences"
              type="number"
              value={params.numSequences}
              onChange={(e) => setParams({ ...params, numSequences: parseInt(e.target.value) || 1 })}
              min={1}
              max={10}
            />
            <p className="text-sm text-muted-foreground">
              Generate multiple candidates (1-10)
            </p>
          </div>

          {/* Design Constraints */}
          <div className="space-y-3">
            <Label className="text-base font-bold">
              Design Constraints | 디자인 제약 조건
            </Label>

            <div className="space-y-3">
              <div className="flex items-start space-x-3 p-3 rounded-lg border bg-green-50 border-green-200">
                <Checkbox
                  id="quality"
                  checked={params.constraints.qualityControl}
                  onCheckedChange={(checked) => updateConstraint('qualityControl', checked as boolean)}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="quality"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Quality Control | 품질 관리
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Length (4-6 kb), GC content (30-65%), no long repeats, ≥7 predicted genes
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-lg border bg-blue-50 border-blue-200">
                <Checkbox
                  id="tropism"
                  checked={params.constraints.tropismFilter}
                  onCheckedChange={(checked) => updateConstraint('tropismFilter', checked as boolean)}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="tropism"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Tropism Filter | 친화성 필터
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Spike protein ≥60% identical to ΦX174 (targets E. coli C)
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-lg border bg-purple-50 border-purple-200">
                <Checkbox
                  id="diversity"
                  checked={params.constraints.diversityFilter}
                  onCheckedChange={(checked) => updateConstraint('diversityFilter', checked as boolean)}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="diversity"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Diversity Filter | 다양성 필터
                  </label>
                  <p className="text-sm text-muted-foreground">
                    &lt;95% AAI to natural proteins, 10-12 genes, novel mutations
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || params.prompt.length < 1}
              className="flex-1"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating... | 생성 중...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Generate Phage | 파지 생성
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setParams({
                  prompt: 'GAGTTT',
                  promptLength: 6,
                  temperature: 0.8,
                  numSequences: 1,
                  constraints: {
                    qualityControl: true,
                    tropismFilter: true,
                    diversityFilter: true,
                  },
                })
                setResults(null)
                setError(null)
              }}
            >
              <RefreshCw className="w-5 h-5" />
            </Button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">{error}</p>
              <p className="text-xs text-red-600 mt-2">
                <strong>Note:</strong> This is an educational simulation. Real EVO2 inference requires
                access to the actual model and significant computational resources.
              </p>
            </div>
          )}

          {/* Info Box */}
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm">
              <strong>Educational Simulation:</strong> This interface demonstrates the phage design process.
              Actual EVO2 model inference requires access to the Arc Institute API and is computationally intensive.
            </p>
            <p className="text-sm mt-2">
              <strong>교육용 시뮬레이션:</strong> 이 인터페이스는 파지 디자인 프로세스를 시연합니다.
              실제 EVO2 모델 추론은 Arc Institute API 액세스와 집약적인 컴퓨팅이 필요합니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Results Section */}
      {results && <PhageResults results={results} />}
    </div>
  )
}
