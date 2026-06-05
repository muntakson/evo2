'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Comparison } from '@/types'
import { Check, X, AlertCircle } from 'lucide-react'

interface ComparisonViewProps {
  comparison: Comparison
}

export function ComparisonView({ comparison }: ComparisonViewProps) {
  const getAgreementIcon = () => {
    if (comparison.agreement === true) {
      return <Check className="w-6 h-6 text-green-600" />
    } else if (comparison.agreement === false) {
      return <X className="w-6 h-6 text-red-600" />
    }
    return <AlertCircle className="w-6 h-6 text-yellow-600" />
  }

  const getAgreementText = () => {
    if (comparison.agreement === true) return 'Agreement'
    if (comparison.agreement === false) return 'Disagreement'
    return 'Uncertain'
  }

  const getClinVarBadge = () => {
    const sig = comparison.clinvar_normalized
    if (!sig) return <Badge variant="outline">Not in ClinVar</Badge>

    switch (sig) {
      case 'pathogenic':
        return <Badge variant="destructive">Pathogenic</Badge>
      case 'benign':
        return <Badge variant="success">Benign</Badge>
      case 'uncertain':
        return <Badge variant="warning">VUS</Badge>
      case 'conflicting':
        return <Badge variant="secondary">Conflicting</Badge>
      default:
        return <Badge variant="outline">{sig}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          EVO2 vs ClinVar Comparison
        </CardTitle>
        <CardDescription>
          Compare AI prediction with clinical database classification
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          {/* EVO2 Prediction */}
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <div className="text-sm text-muted-foreground mb-2">EVO2 Prediction</div>
            <Badge
              variant={comparison.evo2_prediction === 'pathogenic' ? 'destructive' : 'success'}
              className="text-sm mb-2"
            >
              {comparison.evo2_prediction.toUpperCase()}
            </Badge>
            <div className="text-xs text-muted-foreground">
              {Math.round(comparison.evo2_confidence * 100)}% confidence
              <br />
              ({comparison.evo2_confidence_level})
            </div>
          </div>

          {/* Agreement Status */}
          <div className="flex flex-col items-center justify-center p-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-2">
              {getAgreementIcon()}
            </div>
            <div className="text-sm font-medium">{getAgreementText()}</div>
          </div>

          {/* ClinVar Classification */}
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <div className="text-sm text-muted-foreground mb-2">ClinVar Classification</div>
            {getClinVarBadge()}
            {comparison.clinvar_significance && (
              <div className="text-xs text-muted-foreground mt-2">
                {comparison.clinvar_significance}
              </div>
            )}
          </div>
        </div>

        {/* Comparison Note */}
        {comparison.comparison_note && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
            {comparison.comparison_note}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
