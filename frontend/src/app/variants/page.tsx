'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { VariantForm } from '@/components/VariantForm'
import { PredictionResult } from '@/components/PredictionResult'
import { ComparisonView } from '@/components/ComparisonView'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { Loader2, RefreshCw } from 'lucide-react'

export default function VariantsPage() {
  const router = useRouter()
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const [variantId, setVariantId] = useState<number | null>(null)
  const [jobId, setJobId] = useState<number | null>(null)

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [authLoading, isAuthenticated, router])

  // Poll job status
  const { data: job } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => api.getJobStatus(jobId!),
    enabled: !!jobId,
    refetchInterval: (data) => {
      if (data?.state?.data?.status === 'pending' || data?.state?.data?.status === 'running') {
        return 2000 // Poll every 2 seconds while in progress
      }
      return false
    },
  })

  // Get variant details
  const { data: variant } = useQuery({
    queryKey: ['variant', variantId],
    queryFn: () => api.getVariant(variantId!),
    enabled: !!variantId,
  })

  // Get prediction when job completes
  const { data: prediction } = useQuery({
    queryKey: ['prediction', variantId],
    queryFn: () => api.getPrediction(variantId!),
    enabled: !!variantId && job?.status === 'completed',
  })

  // Get comparison when prediction is ready
  const { data: comparison } = useQuery({
    queryKey: ['comparison', variantId],
    queryFn: () => api.getComparison(variantId!),
    enabled: !!prediction,
  })

  const handleVariantSubmit = async (id: number) => {
    setVariantId(id)
    try {
      const newJob = await api.submitPrediction(id)
      setJobId(newJob.id)
    } catch (error) {
      console.error('Failed to submit prediction:', error)
    }
  }

  const handleReset = () => {
    setVariantId(null)
    setJobId(null)
  }

  if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return null // Will redirect
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Variant Effect Prediction</h1>
        <p className="text-muted-foreground">
          Submit a variant to predict its pathogenicity using EVO2
        </p>
      </div>

      {!variantId ? (
        <VariantForm onSubmit={handleVariantSubmit} />
      ) : (
        <div className="space-y-6">
          {/* Job Status */}
          {job && job.status !== 'completed' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Prediction Status
                  <Badge
                    variant={job.status === 'running' ? 'default' : job.status === 'failed' ? 'destructive' : 'secondary'}
                  >
                    {job.status}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {job.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Waiting in queue...</span>
                  </div>
                )}
                {job.status === 'running' && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing variant with EVO2 model...</span>
                  </div>
                )}
                {job.status === 'failed' && (
                  <div className="text-red-600">
                    <p>Prediction failed: {job.error_message}</p>
                    <Button variant="outline" onClick={handleReset} className="mt-2">
                      Try Another Variant
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {prediction && variant && (
            <>
              <PredictionResult variant={variant} prediction={prediction} />
              {comparison && <ComparisonView comparison={comparison} />}
              <div className="flex justify-center">
                <Button variant="outline" onClick={handleReset}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Predict Another Variant
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
