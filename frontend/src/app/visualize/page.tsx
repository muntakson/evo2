'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Globe, Download, AlertCircle, Settings } from 'lucide-react'
import { CircularGenomeMap } from '@/components/visualize/CircularGenomeMap'
import api from '@/lib/api'

interface SequenceData {
  sequence: string
  length: number
  gc_content: number
  prompt?: string
  temperature?: number
  timestamp: string
}

function VisualizeContent() {
  const searchParams = useSearchParams()
  const [sequenceData, setSequenceData] = useState<SequenceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showGCContent, setShowGCContent] = useState(true)
  const [showGCSkew, setShowGCSkew] = useState(true)

  useEffect(() => {
    const sequenceId = searchParams.get('sequence_id')

    if (sequenceId) {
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
      const visualizeData = localStorage.getItem('visualizeSequence')
      const analysisData = localStorage.getItem('analysisSequence')
      const stored = visualizeData || analysisData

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

  const downloadSVG = () => {
    const svg = document.querySelector('#circular-genome-map')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([svgData], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `genome_map_${new Date().getTime()}.svg`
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
          <h1 className="text-3xl font-bold mb-2">Circular Genome Visualization</h1>
          <p className="text-muted-foreground">
            Proksee-style circular genome map for generated sequences
          </p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No sequence data available. Please generate a sequence first from the Examples page, then click the "Visualize" button.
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
              <Globe className="w-8 h-8 text-primary" />
              Circular Genome Visualization
            </h1>
            <p className="text-muted-foreground">
              Interactive circular genome map • {sequenceData.length.toLocaleString()} bp • GC {sequenceData.gc_content.toFixed(1)}%
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={downloadSVG} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Download SVG
            </Button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Display Options
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">Show ORF Labels</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showGCContent}
                onChange={(e) => setShowGCContent(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">GC Content Track</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showGCSkew}
                onChange={(e) => setShowGCSkew(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">GC Skew Track</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Circular Genome Map */}
      <Card>
        <CardHeader>
          <CardTitle>Genome Map</CardTitle>
          <CardDescription>
            Circular representation with ORFs, GC content, and GC skew
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CircularGenomeMap
            sequence={sequenceData.sequence}
            showLabels={showLabels}
            showGCContent={showGCContent}
            showGCSkew={showGCSkew}
          />
        </CardContent>
      </Card>

      {/* Legend */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">ORF Tracks</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-3 bg-blue-500 rounded" />
                  <span className="text-sm">Forward Strand ORFs (+)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-3 bg-orange-500 rounded" />
                  <span className="text-sm">Reverse Strand ORFs (-)</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Analysis Tracks</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-3 bg-green-500 rounded" />
                  <span className="text-sm">High GC Content (&gt;50%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-3 bg-red-500 rounded" />
                  <span className="text-sm">Low GC Content (&lt;50%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-3 bg-purple-500 rounded" />
                  <span className="text-sm">GC Skew (G-C)/(G+C)</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function VisualizePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>}>
      <VisualizeContent />
    </Suspense>
  )
}
