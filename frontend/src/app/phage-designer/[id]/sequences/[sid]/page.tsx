'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowLeft,
  Loader2,
  Download,
  CheckCircle2,
  XCircle,
  DnaIcon,
  ActivityIcon,
} from 'lucide-react'

interface SequenceData {
  id: number
  sequence_identifier: string
  sequence: string
  length: number
  gc_content: number
  passed_quality_filter: boolean
  passed_tropism_filter: boolean
  passed_diversity_filter: boolean
  num_predicted_genes?: number
  spike_protein_identity?: number
  avg_amino_acid_identity?: number
  evo2_score?: number
  evo2_perplexity?: number
  shannon_diversity?: number
}

interface GeneAnnotation {
  id: number
  gene_name?: string
  gene_number: number
  start_position: number
  end_position: number
  strand: string
  length: number
  predicted_function?: string
  blast_identity?: number
  is_overlapping: boolean
}

export default function SequenceDetailPage() {
  const params = useParams()
  const projectId = parseInt(params.id as string)
  const sequenceId = parseInt(params.sid as string)

  const [sequence, setSequence] = useState<SequenceData | null>(null)
  const [annotations, setAnnotations] = useState<GeneAnnotation[]>([])
  const [loading, setLoading] = useState(true)
  const [annotating, setAnnotating] = useState(false)

  useEffect(() => {
    loadSequence()
  }, [sequenceId])

  const loadSequence = async () => {
    try {
      setLoading(true)

      // Get sequence details
      const seqResponse = await fetch(`/api/phage/sequences/${sequenceId}`)
      const seqData = await seqResponse.json()
      setSequence(seqData)

      // Get annotations
      const annResponse = await fetch(`/api/phage/sequences/${sequenceId}/annotations`)
      const annData = await annResponse.json()
      setAnnotations(annData.annotations || [])

    } catch (error) {
      console.error('Failed to load sequence:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAnnotate = async () => {
    try {
      setAnnotating(true)
      const response = await fetch(`/api/phage/sequences/${sequenceId}/annotate`, {
        method: 'POST',
      })

      if (response.ok) {
        // Wait a bit then reload annotations
        setTimeout(() => {
          loadSequence()
          setAnnotating(false)
        }, 3000)
      }
    } catch (error) {
      console.error('Annotation failed:', error)
      setAnnotating(false)
    }
  }

  const handleExport = async (format: 'fasta' | 'genbank') => {
    try {
      const response = await fetch(`/api/phage/sequences/${sequenceId}/export/${format}`)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${sequence?.sequence_identifier}.${format === 'genbank' ? 'gb' : 'fasta'}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      alert('Export failed')
      console.error(error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  if (!sequence) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <p className="text-red-800">Sequence not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Back Button */}
      <Link href={`/phage-designer/${projectId}/results`}>
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Results
        </Button>
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold flex items-center gap-3">
          <DnaIcon className="w-10 h-10 text-blue-500" />
          {sequence.sequence_identifier}
        </h1>
        <p className="text-lg text-muted-foreground mt-2">
          {sequence.length.toLocaleString()} bp • GC: {sequence.gc_content.toFixed(1)}%
        </p>
      </div>

      {/* Status Badges */}
      <div className="flex gap-2 mb-6">
        {sequence.passed_quality_filter ? (
          <Badge className="bg-green-500">
            <CheckCircle2 className="w-4 h-4 mr-1" />
            Quality PASS
          </Badge>
        ) : (
          <Badge variant="destructive">
            <XCircle className="w-4 h-4 mr-1" />
            Quality FAIL
          </Badge>
        )}

        {sequence.passed_tropism_filter ? (
          <Badge className="bg-blue-500">
            <CheckCircle2 className="w-4 h-4 mr-1" />
            Tropism PASS
          </Badge>
        ) : (
          <Badge variant="destructive">
            <XCircle className="w-4 h-4 mr-1" />
            Tropism FAIL
          </Badge>
        )}

        {sequence.passed_diversity_filter ? (
          <Badge className="bg-purple-500">
            <CheckCircle2 className="w-4 h-4 mr-1" />
            Diversity PASS
          </Badge>
        ) : (
          <Badge variant="destructive">
            <XCircle className="w-4 h-4 mr-1" />
            Diversity FAIL
          </Badge>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="genes">
            Genes ({annotations.length})
          </TabsTrigger>
          <TabsTrigger value="sequence">Sequence</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Length:</span>
                  <span className="font-medium">{sequence.length.toLocaleString()} bp</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">GC Content:</span>
                  <span className="font-medium">{sequence.gc_content.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Predicted Genes:</span>
                  <span className="font-medium">{sequence.num_predicted_genes || annotations.length}</span>
                </div>
                {annotations.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Overlapping Genes:</span>
                    <span className="font-medium">
                      {annotations.filter((a) => a.is_overlapping).length}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Filter Results */}
            <Card>
              <CardHeader>
                <CardTitle>Filter Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {sequence.spike_protein_identity !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Spike Identity:</span>
                    <span className="font-medium">{sequence.spike_protein_identity.toFixed(1)}%</span>
                  </div>
                )}
                {sequence.avg_amino_acid_identity !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">AAI:</span>
                    <span className="font-medium">{sequence.avg_amino_acid_identity.toFixed(1)}%</span>
                  </div>
                )}
                {sequence.shannon_diversity !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shannon Diversity:</span>
                    <span className="font-medium">{sequence.shannon_diversity.toFixed(3)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Export Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Export & Analysis</CardTitle>
              <CardDescription>Download sequence or run additional analysis</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Button onClick={() => handleExport('fasta')}>
                <Download className="w-4 h-4 mr-2" />
                Export FASTA
              </Button>
              <Button onClick={() => handleExport('genbank')} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export GenBank
              </Button>
              {annotations.length === 0 && (
                <Button
                  onClick={handleAnnotate}
                  variant="outline"
                  disabled={annotating}
                >
                  {annotating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Annotating...
                    </>
                  ) : (
                    <>
                      <ActivityIcon className="w-4 h-4 mr-2" />
                      Run Gene Prediction
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Genes Tab */}
        <TabsContent value="genes">
          <Card>
            <CardHeader>
              <CardTitle>Gene Annotations</CardTitle>
              <CardDescription>
                {annotations.length > 0
                  ? `${annotations.length} genes predicted`
                  : 'No annotations yet'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {annotations.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    No gene annotations available
                  </p>
                  <Button onClick={handleAnnotate} disabled={annotating}>
                    {annotating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Running...
                      </>
                    ) : (
                      'Run Gene Prediction'
                    )}
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Gene</th>
                        <th className="text-left p-2">Position</th>
                        <th className="text-left p-2">Strand</th>
                        <th className="text-left p-2">Length</th>
                        <th className="text-left p-2">Function</th>
                        <th className="text-left p-2">Identity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {annotations.map((gene) => (
                        <tr key={gene.id} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-mono">
                            {gene.gene_name || `Gene ${gene.gene_number}`}
                            {gene.is_overlapping && (
                              <Badge variant="outline" className="ml-2 text-xs">
                                Overlap
                              </Badge>
                            )}
                          </td>
                          <td className="p-2 font-mono text-sm">
                            {gene.start_position}..{gene.end_position}
                          </td>
                          <td className="p-2 text-center">
                            <Badge variant={gene.strand === '+' ? 'default' : 'secondary'}>
                              {gene.strand}
                            </Badge>
                          </td>
                          <td className="p-2">{gene.length} bp</td>
                          <td className="p-2 text-sm">
                            {gene.predicted_function || 'Unknown'}
                          </td>
                          <td className="p-2">
                            {gene.blast_identity
                              ? `${gene.blast_identity.toFixed(1)}%`
                              : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sequence Tab */}
        <TabsContent value="sequence">
          <Card>
            <CardHeader>
              <CardTitle>DNA Sequence</CardTitle>
              <CardDescription>{sequence.length.toLocaleString()} bp</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
                <pre className="font-mono text-xs whitespace-pre-wrap break-all">
                  {sequence.sequence.match(/.{1,80}/g)?.join('\n')}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Metrics Tab */}
        <TabsContent value="metrics">
          <Card>
            <CardHeader>
              <CardTitle>Quality Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {sequence.evo2_score !== undefined && sequence.evo2_score !== null && (
                <div>
                  <h4 className="font-semibold mb-2">Evo2 Score</h4>
                  <p className="text-2xl font-mono">{sequence.evo2_score.toFixed(6)}</p>
                  <p className="text-sm text-muted-foreground">
                    Log probability from Evo2 model
                  </p>
                </div>
              )}

              {sequence.evo2_perplexity !== undefined && sequence.evo2_perplexity !== null && (
                <div>
                  <h4 className="font-semibold mb-2">Perplexity</h4>
                  <p className="text-2xl font-mono">{sequence.evo2_perplexity.toFixed(3)}</p>
                  <p className="text-sm text-muted-foreground">
                    Lower is better
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-semibold mb-2">GC Content</h4>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-blue-500 h-4 rounded-full"
                    style={{ width: `${sequence.gc_content}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {sequence.gc_content.toFixed(2)}% (target: 44.8% for ΦX174)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
