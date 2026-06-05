'use client'

interface ConfidenceGaugeProps {
  score: number
  level: 'high' | 'medium' | 'low'
  prediction: 'pathogenic' | 'benign' | 'uncertain'
}

export function ConfidenceGauge({ score, level, prediction }: ConfidenceGaugeProps) {
  const percentage = Math.round(score * 100)

  const getColor = () => {
    if (prediction === 'pathogenic') {
      return level === 'high' ? 'text-red-600' : level === 'medium' ? 'text-orange-500' : 'text-yellow-500'
    }
    return level === 'high' ? 'text-green-600' : level === 'medium' ? 'text-teal-500' : 'text-yellow-500'
  }

  const getBackgroundColor = () => {
    if (prediction === 'pathogenic') {
      return level === 'high' ? 'stroke-red-600' : level === 'medium' ? 'stroke-orange-500' : 'stroke-yellow-500'
    }
    return level === 'high' ? 'stroke-green-600' : level === 'medium' ? 'stroke-teal-500' : 'stroke-yellow-500'
  }

  // SVG arc calculation
  const radius = 60
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference * 0.75 // 270 degrees arc

  return (
    <div className="relative w-40 h-40">
      <svg className="w-full h-full transform -rotate-135" viewBox="0 0 150 150">
        {/* Background arc */}
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
        />
        {/* Progress arc */}
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          className={getBackgroundColor()}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>

      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getColor()}`}>
          {percentage}%
        </span>
        <span className="text-xs text-muted-foreground uppercase tracking-wide">
          {level} confidence
        </span>
      </div>
    </div>
  )
}
