'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'
import type { VariantCreate, VariantValidation } from '@/types'
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  HelpCircle,
  CheckCircle2,
  XCircle
} from 'lucide-react'

const CHROMOSOMES = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', 'X', 'Y', 'MT'
]

interface VariantFormProps {
  onSubmit: (variantId: number) => void
}

interface ParsedError {
  type: 'reference_mismatch' | 'validation' | 'network' | 'unknown'
  message: string
  expected?: string
  found?: string
  position?: string
  chromosome?: string
}

function parseError(error: unknown, formData: VariantCreate): ParsedError {
  let errorMessage = ''

  if (error instanceof Error) {
    errorMessage = error.message
  } else if (typeof error === 'string') {
    errorMessage = error
  } else {
    errorMessage = 'Unknown error occurred'
  }

  // Check for reference allele mismatch
  const mismatchMatch = errorMessage.match(/Reference allele mismatch: expected '([A-Z]+)', found '([A-Z]+)'/)
  if (mismatchMatch) {
    return {
      type: 'reference_mismatch',
      message: errorMessage,
      expected: mismatchMatch[1],
      found: mismatchMatch[2],
      position: formData.position.toString(),
      chromosome: formData.chromosome
    }
  }

  // Check for network errors
  if (errorMessage.includes('Network') || errorMessage.includes('fetch') || errorMessage.includes('status code')) {
    return {
      type: 'network',
      message: errorMessage
    }
  }

  // Check for validation errors
  if (errorMessage.includes('Invalid') || errorMessage.includes('validation')) {
    return {
      type: 'validation',
      message: errorMessage
    }
  }

  return {
    type: 'unknown',
    message: errorMessage
  }
}

interface ErrorGuideProps {
  error: ParsedError
}

function ErrorGuide({ error }: ErrorGuideProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  return (
    <div className="rounded-lg border-2 border-red-200 bg-red-50 overflow-hidden">
      {/* Error Header - Always visible */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-red-100 hover:bg-red-150 transition-colors"
      >
        <div className="flex items-center gap-2 text-red-700">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-semibold">
            {error.type === 'reference_mismatch' && '참조 대립유전자 불일치 오류'}
            {error.type === 'network' && '서버 연결 오류'}
            {error.type === 'validation' && '입력값 검증 오류'}
            {error.type === 'unknown' && '오류 발생'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-red-600">
          <span className="text-sm">자세히 보기</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Collapsible Content */}
      {isExpanded && (
        <div className="px-4 py-4 space-y-4">
          {/* Reference Mismatch Error */}
          {error.type === 'reference_mismatch' && (
            <>
              {/* What happened */}
              <div className="space-y-2">
                <h4 className="font-bold text-red-800 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  무슨 일이 일어났나요?
                </h4>
                <div className="bg-white rounded-lg p-3 border border-red-200">
                  <p className="text-sm text-gray-700">
                    입력한 <strong>참조 대립유전자(Reference Allele)</strong>가
                    실제 인간 유전체(hg38)의 해당 위치에 있는 염기와 일치하지 않습니다.
                  </p>
                  <div className="mt-3 font-mono text-sm bg-slate-100 rounded p-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-gray-500">입력한 값:</span>
                        <span className="ml-2 text-red-600 font-bold">{error.expected}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">실제 유전체:</span>
                        <span className="ml-2 text-green-600 font-bold">{error.found}</span>
                      </div>
                    </div>
                    <div className="mt-1 text-gray-500">
                      위치: chr{error.chromosome}:{error.position}
                    </div>
                  </div>
                </div>
              </div>

              {/* Why this happens */}
              <div className="space-y-2">
                <h4 className="font-bold text-amber-700 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" />
                  왜 이런 오류가 발생하나요?
                </h4>
                <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-sm space-y-2">
                  <p><strong>가능한 원인:</strong></p>
                  <ul className="list-disc list-inside space-y-1 text-gray-700">
                    <li>위치(Position)를 잘못 입력했을 수 있어요</li>
                    <li>다른 데이터베이스(예: dbSNP)에서 복사한 정보가 좌표 체계가 다를 수 있어요</li>
                    <li>참조 대립유전자와 변이 대립유전자를 반대로 입력했을 수 있어요</li>
                  </ul>
                </div>
              </div>

              {/* How to fix */}
              <div className="space-y-2">
                <h4 className="font-bold text-green-700 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  어떻게 해결하나요?
                </h4>
                <div className="bg-green-50 rounded-lg p-3 border border-green-200 text-sm space-y-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>방법 1: 참조 대립유전자 수정</strong>
                      <p className="text-gray-600">
                        Reference Allele를 <code className="bg-green-100 px-1 rounded font-mono">{error.found}</code>로
                        변경하세요. 실제 유전체에 있는 값입니다.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>방법 2: 위치 확인</strong>
                      <p className="text-gray-600">
                        원하는 변이의 정확한 위치가 맞는지 확인하세요.
                        1-based 좌표계를 사용합니다 (첫 번째 염기가 1번).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong>방법 3: 먼저 Validate 버튼 사용</strong>
                      <p className="text-gray-600">
                        &quot;Submit & Predict&quot; 전에 &quot;Validate&quot; 버튼을 눌러
                        입력값이 올바른지 먼저 확인하세요.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick fix suggestion */}
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>빠른 해결:</strong> Reference Allele를
                  <code className="bg-blue-100 px-1 mx-1 rounded font-mono font-bold">{error.found}</code>
                  로 변경하고 다시 시도해보세요!
                </p>
              </div>
            </>
          )}

          {/* Network Error */}
          {error.type === 'network' && (
            <>
              <div className="space-y-2">
                <h4 className="font-bold text-red-800 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  무슨 일이 일어났나요?
                </h4>
                <div className="bg-white rounded-lg p-3 border border-red-200 text-sm">
                  <p>서버와의 통신 중 오류가 발생했습니다.</p>
                  <p className="mt-2 font-mono text-xs text-gray-500">{error.message}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-green-700 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  어떻게 해결하나요?
                </h4>
                <div className="bg-green-50 rounded-lg p-3 border border-green-200 text-sm space-y-2">
                  <ul className="list-disc list-inside space-y-1 text-gray-700">
                    <li>인터넷 연결을 확인하세요</li>
                    <li>잠시 후 다시 시도해보세요</li>
                    <li>문제가 계속되면 선생님께 문의하세요</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {/* Validation Error */}
          {error.type === 'validation' && (
            <>
              <div className="space-y-2">
                <h4 className="font-bold text-red-800 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  무슨 일이 일어났나요?
                </h4>
                <div className="bg-white rounded-lg p-3 border border-red-200 text-sm">
                  <p>입력한 값이 올바른 형식이 아닙니다.</p>
                  <p className="mt-2 font-mono text-xs text-gray-500">{error.message}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-green-700 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  확인해보세요
                </h4>
                <div className="bg-green-50 rounded-lg p-3 border border-green-200 text-sm space-y-2">
                  <ul className="list-disc list-inside space-y-1 text-gray-700">
                    <li>대립유전자는 A, T, G, C 중 하나여야 합니다</li>
                    <li>위치(Position)는 양수여야 합니다</li>
                    <li>참조 대립유전자와 변이 대립유전자는 달라야 합니다</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {/* Unknown Error */}
          {error.type === 'unknown' && (
            <div className="space-y-2">
              <div className="bg-white rounded-lg p-3 border border-red-200 text-sm">
                <p>예상치 못한 오류가 발생했습니다.</p>
                <p className="mt-2 font-mono text-xs text-gray-500">{error.message}</p>
              </div>
              <p className="text-sm text-gray-600">
                문제가 계속되면 선생님께 문의하세요.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function VariantForm({ onSubmit }: VariantFormProps) {
  const [formData, setFormData] = useState<VariantCreate>({
    chromosome: '17',
    position: 43045727,
    ref_allele: 'T',
    alt_allele: 'C',
    assembly: 'hg38',
    gene_symbol: 'BRCA1'
  })

  const [validation, setValidation] = useState<VariantValidation | null>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<ParsedError | null>(null)

  const handleChange = (field: keyof VariantCreate, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setValidation(null)
    setError(null)
  }

  const handleValidate = async () => {
    setIsValidating(true)
    setError(null)
    try {
      const result = await api.validateVariant(formData)
      setValidation(result)

      // If validation failed, parse and show errors
      if (!result.valid && result.errors.length > 0) {
        const errorMessage = result.errors.join('. ')
        setError(parseError(new Error(errorMessage), formData))
      }
    } catch (err: unknown) {
      setError(parseError(err, formData))
    } finally {
      setIsValidating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const variant = await api.createVariant(formData)
      onSubmit(variant.id)
    } catch (err: unknown) {
      setError(parseError(err, formData))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>Submit Variant</span>
        </CardTitle>
        <CardDescription>
          Enter variant coordinates to predict pathogenicity using EVO2
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assembly">Assembly</Label>
              <Select
                id="assembly"
                value={formData.assembly}
                onChange={(e) => handleChange('assembly', e.target.value)}
              >
                <option value="hg38">GRCh38 / hg38</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chromosome">Chromosome</Label>
              <Select
                id="chromosome"
                value={formData.chromosome}
                onChange={(e) => handleChange('chromosome', e.target.value)}
              >
                {CHROMOSOMES.map(chr => (
                  <option key={chr} value={chr}>chr{chr}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="position">Position (1-based)</Label>
            <Input
              id="position"
              type="number"
              value={formData.position}
              onChange={(e) => handleChange('position', parseInt(e.target.value))}
              placeholder="e.g., 43045727"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ref_allele">Reference Allele</Label>
              <Input
                id="ref_allele"
                value={formData.ref_allele}
                onChange={(e) => handleChange('ref_allele', e.target.value.toUpperCase())}
                placeholder="e.g., T"
                maxLength={10}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="alt_allele">Alternate Allele</Label>
              <Input
                id="alt_allele"
                value={formData.alt_allele}
                onChange={(e) => handleChange('alt_allele', e.target.value.toUpperCase())}
                placeholder="e.g., C"
                maxLength={10}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="gene_symbol">Gene Symbol (optional)</Label>
            <Input
              id="gene_symbol"
              value={formData.gene_symbol || ''}
              onChange={(e) => handleChange('gene_symbol', e.target.value.toUpperCase())}
              placeholder="e.g., BRCA1"
            />
          </div>

          {validation && validation.valid && (
            <div className="p-3 rounded-md bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 text-green-700">
                <Badge variant="success">Valid</Badge>
                <span>Reference allele verified against hg38</span>
              </div>
            </div>
          )}

          {error && (
            <ErrorGuide error={error} />
          )}

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleValidate}
              disabled={isValidating}
            >
              {isValidating ? 'Validating...' : 'Validate'}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || (validation !== null && !validation.valid)}
            >
              {isSubmitting ? 'Submitting...' : 'Submit & Predict'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
