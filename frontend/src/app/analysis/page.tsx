'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, BarChart3, Download, AlertCircle, Dna } from 'lucide-react'
import { SequenceInfographic } from '@/components/analysis/SequenceInfographic'
import api from '@/lib/api'

interface SequenceData {
  sequence: string
  length: number
  gc_content: number
  prompt?: string
  temperature?: number
  timestamp: string
}

function AnalysisContent() {
  const searchParams = useSearchParams()
  const [sequenceData, setSequenceData] = useState<SequenceData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sequenceId = searchParams.get('sequence_id')

    if (sequenceId) {
      // Load from backend API
      api.getSavedSequence(parseInt(sequenceId))
        .then((saved) => {
          setSequenceData({
            sequence: saved.sequence,
            length: saved.length,
            gc_content: saved.gc_content,
            prompt: saved.prompt || undefined,
            temperature: saved.temperature || undefined,
            timestamp: saved.created_at,
          })
        })
        .catch((err) => console.error('Failed to load sequence:', err))
        .finally(() => setLoading(false))
    } else {
      // Fallback to localStorage
      const stored = localStorage.getItem('analysisSequence')
      if (stored) {
        try {
          setSequenceData(JSON.parse(stored))
        } catch (err) {
          console.error('Failed to parse sequence data:', err)
        }
      }
      setLoading(false)
    }
  }, [searchParams])

  const downloadReport = () => {
    if (!sequenceData) return

    const report = `EVO2 Sequence Analysis Report
Generated: ${new Date(sequenceData.timestamp).toLocaleString()}

BASIC STATISTICS
================
Length: ${sequenceData.length} bp
GC Content: ${sequenceData.gc_content.toFixed(2)}%
${sequenceData.prompt ? `Prompt: ${sequenceData.prompt}` : ''}
${sequenceData.temperature ? `Temperature: ${sequenceData.temperature}` : ''}

SEQUENCE
========
${sequenceData.sequence}
`

    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `evo2_analysis_${new Date().getTime()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  if (!sequenceData) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Sequence Analysis</h1>
          <p className="text-muted-foreground">
            Analyze generated DNA sequences with comprehensive visualizations and statistics
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No sequence data available. Please generate a sequence first from the Examples page, then click the "Analyze" button.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
              <BarChart3 className="w-8 h-8 text-primary" />
              Sequence Analysis
            </h1>
            <p className="text-muted-foreground">
              Generated on {new Date(sequenceData.timestamp).toLocaleString()}
            </p>
          </div>
          <Button onClick={downloadReport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Download Report
          </Button>
        </div>
      </div>

      {/* Basic Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sequence Length</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sequenceData.length.toLocaleString()} bp</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">GC Content</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sequenceData.gc_content.toFixed(2)}%</div>
          </CardContent>
        </Card>

        {sequenceData.temperature && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Temperature</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sequenceData.temperature}</div>
            </CardContent>
          </Card>
        )}

        {sequenceData.prompt && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Prompt Length</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sequenceData.prompt.length} bp</div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Sequence Infographic */}
      <SequenceInfographic sequence={sequenceData.sequence} />

      {/* Sequence Display */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="w-5 h-5" />
            Full Sequence
          </CardTitle>
          <CardDescription>
            Complete generated sequence ({sequenceData.length} bp)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-slate-100 p-4 rounded font-mono text-xs break-all max-h-96 overflow-y-auto">
            {sequenceData.prompt && (
              <span className="text-primary font-bold bg-blue-100">{sequenceData.prompt}</span>
            )}
            {sequenceData.prompt
              ? sequenceData.sequence.substring(sequenceData.prompt.length)
              : sequenceData.sequence
            }
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function AnalysisPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>}>
      <AnalysisContent />
    </Suspense>
  )
}
