'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ConfidenceGauge } from './ConfidenceGauge'
import type { Prediction, Variant } from '@/types'
import { formatNumber, formatDate } from '@/lib/utils'

interface PredictionResultProps {
  variant: Variant
  prediction: Prediction
}

export function PredictionResult({ variant, prediction }: PredictionResultProps) {
  const isPredictionPathogenic = prediction.pathogenicity_prediction === 'pathogenic'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>EVO2 Prediction Result</span>
          <Badge
            variant={isPredictionPathogenic ? 'destructive' : 'success'}
            className="text-sm"
          >
            {prediction.pathogenicity_prediction.toUpperCase()}
          </Badge>
        </CardTitle>
        <CardDescription>
          {variant.notation}
          {variant.gene_symbol && ` (${variant.gene_symbol})`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Confidence Gauge */}
        <div className="flex justify-center">
          <ConfidenceGauge
            score={prediction.confidence_score}
            level={prediction.confidence_level}
            prediction={prediction.pathogenicity_prediction}
          />
        </div>

        {/* Score Details */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-sm text-muted-foreground">Reference Score</div>
            <div className="text-lg font-mono">{formatNumber(prediction.ref_score, 6)}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-sm text-muted-foreground">Variant Score</div>
            <div className="text-lg font-mono">{formatNumber(prediction.var_score, 6)}</div>
          </div>
          <div className={`p-3 rounded-lg ${isPredictionPathogenic ? 'bg-red-50' : 'bg-green-50'}`}>
            <div className="text-sm text-muted-foreground">Delta Score</div>
            <div className={`text-lg font-mono font-bold ${isPredictionPathogenic ? 'text-red-600' : 'text-green-600'}`}>
              {formatNumber(prediction.delta_score, 6)}
            </div>
          </div>
        </div>

        {/* Interpretation */}
        <div className="p-4 bg-slate-50 rounded-lg">
          <h4 className="font-medium mb-2">Interpretation</h4>
          <p className="text-sm text-muted-foreground">
            {isPredictionPathogenic ? (
              <>
                The variant shows a <strong>negative delta score</strong> ({formatNumber(prediction.delta_score, 6)}),
                indicating the alternate allele is less likely according to the EVO2 model.
                This suggests the variant may be <strong>deleterious</strong>.
              </>
            ) : (
              <>
                The variant shows a delta score near or above zero ({formatNumber(prediction.delta_score, 6)}),
                indicating the alternate allele is similarly or more likely according to the EVO2 model.
                This suggests the variant is likely <strong>benign</strong>.
              </>
            )}
          </p>
        </div>

        {/* Metadata */}
        <div className="text-xs text-muted-foreground border-t pt-4">
          <div className="flex justify-between">
            <span>Model: {prediction.model_version}</span>
            <span>Processing: {prediction.processing_time_ms}ms</span>
            <span>Predicted: {formatDate(prediction.created_at)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
