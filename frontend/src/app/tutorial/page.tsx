'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dna,
  Brain,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Beaker,
  Target,
  Lightbulb,
  Play,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Search
} from 'lucide-react'
import Link from 'next/link'

export default function TutorialPage() {
  const [expandedSection, setExpandedSection] = useState<string | null>('intro')

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <Badge variant="secondary" className="text-sm px-4 py-1">
          AP 생물학 - 유전학 튜토리얼
        </Badge>
        <h1 className="text-4xl font-bold text-primary flex items-center justify-center gap-3">
          <Dna className="w-10 h-10" />
          EVO2와 함께하는 유전체 탐험
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          인공지능으로 DNA 변이의 영향을 예측하는 방법을 배워보세요!
        </p>
      </div>

      {/* Welcome Card */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-yellow-500" />
            안녕하세요, 미래의 유전학자 여러분!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-lg">
          <p>
            여러분은 지금 <strong>최첨단 AI 기술</strong>을 사용해서
            DNA 변이가 우리 몸에 어떤 영향을 미치는지 예측하는 방법을 배우게 됩니다.
          </p>
          <p>
            이 포털에서 사용하는 <strong>EVO2</strong>는 Arc Institute에서 개발한
            <strong> 70억 개의 파라미터</strong>를 가진 거대한 유전체 AI 모델입니다.
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
            <p className="flex items-start gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
              <span>
                <strong>재미있는 사실:</strong> EVO2는 수십억 개의 DNA 서열을 학습해서
                마치 우리가 언어를 이해하듯이 DNA의 &quot;언어&quot;를 이해합니다!
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Tutorial Sections */}
      <div className="space-y-4">
        {/* Section 1: What is DNA? */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('dna')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</span>
                DNA란 무엇인가요?
              </span>
              {expandedSection === 'dna' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'dna' && (
            <CardContent className="space-y-4">
              <p>
                DNA(디옥시리보핵산)는 우리 몸의 <strong>설계도</strong>입니다.
                4가지 염기로 이루어져 있어요:
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { base: 'A', name: '아데닌 (Adenine)', color: 'bg-green-100 text-green-700 border-green-300' },
                  { base: 'T', name: '티민 (Thymine)', color: 'bg-red-100 text-red-700 border-red-300' },
                  { base: 'G', name: '구아닌 (Guanine)', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
                  { base: 'C', name: '시토신 (Cytosine)', color: 'bg-blue-100 text-blue-700 border-blue-300' },
                ].map(({ base, name, color }) => (
                  <div key={base} className={`p-4 rounded-lg border-2 text-center ${color}`}>
                    <div className="text-3xl font-bold">{base}</div>
                    <div className="text-sm mt-1">{name}</div>
                  </div>
                ))}
              </div>
              <p>
                이 4개의 글자가 약 <strong>30억 개</strong>나 연결되어 우리의 유전 정보를 담고 있습니다!
              </p>
            </CardContent>
          )}
        </Card>

        {/* Section 2: What is a Variant? */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('variant')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold">2</span>
                변이(Variant)란 무엇인가요?
              </span>
              {expandedSection === 'variant' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'variant' && (
            <CardContent className="space-y-4">
              <p>
                DNA 서열에서 한 글자가 다른 글자로 바뀌는 것을
                <strong> SNV(단일 염기 변이, Single Nucleotide Variant)</strong>라고 합니다.
              </p>
              <div className="bg-slate-100 rounded-lg p-6 font-mono text-center space-y-2">
                <div className="text-lg">
                  정상: ...ATG<span className="text-green-600 font-bold text-2xl">T</span>TAG...
                </div>
                <div className="text-2xl">↓</div>
                <div className="text-lg">
                  변이: ...ATG<span className="text-red-600 font-bold text-2xl">C</span>TAG...
                </div>
              </div>
              <p>
                위 예시에서 <span className="text-green-600 font-bold">T</span>가
                <span className="text-red-600 font-bold"> C</span>로 바뀌었네요!
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p>
                  <strong>중요:</strong> 모든 변이가 나쁜 것은 아니에요!
                  어떤 변이는 아무 영향이 없고(양성, Benign),
                  어떤 변이는 질병을 일으킬 수 있습니다(병원성, Pathogenic).
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 3: What is EVO2? */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('evo2')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-bold">3</span>
                EVO2는 어떻게 작동하나요?
              </span>
              {expandedSection === 'evo2' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'evo2' && (
            <CardContent className="space-y-4">
              <p>
                EVO2는 <strong>대규모 언어 모델(LLM)</strong>의 유전체 버전입니다.
                ChatGPT가 인간의 언어를 이해하듯이, EVO2는 DNA의 언어를 이해합니다!
              </p>

              <div className="grid md:grid-cols-3 gap-4 my-6">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                  <CardContent className="pt-6 text-center">
                    <Brain className="w-12 h-12 mx-auto text-blue-600 mb-3" />
                    <h4 className="font-bold">70억 파라미터</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      거대한 신경망으로 복잡한 패턴을 학습
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                  <CardContent className="pt-6 text-center">
                    <BookOpen className="w-12 h-12 mx-auto text-green-600 mb-3" />
                    <h4 className="font-bold">수십억 서열 학습</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      다양한 생물의 DNA 서열을 학습
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                  <CardContent className="pt-6 text-center">
                    <Target className="w-12 h-12 mx-auto text-purple-600 mb-3" />
                    <h4 className="font-bold">높은 정확도</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      변이의 영향을 정밀하게 예측
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-slate-100 rounded-lg p-6">
                <h4 className="font-bold mb-3">EVO2의 예측 원리:</h4>
                <ol className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">1</span>
                    <span>정상 DNA 서열의 &quot;자연스러움&quot; 점수를 계산합니다</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">2</span>
                    <span>변이된 DNA 서열의 &quot;자연스러움&quot; 점수를 계산합니다</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">3</span>
                    <span>두 점수의 차이를 비교해서 변이가 해로운지 판단합니다</span>
                  </li>
                </ol>
                <p className="mt-4 text-sm text-muted-foreground">
                  점수가 크게 낮아지면 → 병원성(Pathogenic) 가능성 높음<br/>
                  점수 차이가 작으면 → 양성(Benign) 가능성 높음
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 4: Try it yourself! */}
        <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-transparent">
          <CardHeader
            className="cursor-pointer hover:bg-green-100/50 transition-colors"
            onClick={() => toggleSection('try')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm font-bold">4</span>
                직접 해보기: Hello World 실습
              </span>
              {expandedSection === 'try' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'try' && (
            <CardContent className="space-y-6">
              <p className="text-lg">
                자, 이제 직접 변이의 영향을 예측해 볼까요?
                아래의 예제를 따라해 보세요!
              </p>

              <div className="bg-white rounded-lg border-2 border-dashed border-green-300 p-6">
                <h4 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Beaker className="w-5 h-5 text-green-600" />
                  실습 예제: BRCA1 유전자 변이
                </h4>

                <p className="mb-4">
                  <strong>BRCA1</strong>은 유방암과 관련된 중요한 유전자입니다.
                  이 유전자의 변이를 분석해 보겠습니다.
                </p>

                <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm text-muted-foreground">유전자</span>
                      <div className="font-mono font-bold">BRCA1</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">염색체</span>
                      <div className="font-mono font-bold">17번</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">위치</span>
                      <div className="font-mono font-bold">43,045,727</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">변이</span>
                      <div className="font-mono">
                        <span className="text-green-600 font-bold">T</span> →
                        <span className="text-red-600 font-bold"> C</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <h5 className="font-bold">실습 단계:</h5>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>1. 상단 메뉴에서 &quot;Predict&quot;를 클릭하세요</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>2. Gene Symbol에 &quot;BRCA1&quot;을 입력하세요</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>3. Position에 &quot;43045727&quot;을 입력하세요</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>4. Reference에 &quot;T&quot;, Alternate에 &quot;C&quot;를 입력하세요</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>5. &quot;Predict&quot; 버튼을 클릭하고 결과를 확인하세요!</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <Link href="/variants">
                    <Button size="lg" className="w-full">
                      <Play className="w-5 h-5 mr-2" />
                      지금 바로 예측하러 가기
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 5: Understanding Results */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('results')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-bold">5</span>
                결과 이해하기
              </span>
              {expandedSection === 'results' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'results' && (
            <CardContent className="space-y-4">
              <p>예측 결과에서 볼 수 있는 정보들을 알아보겠습니다:</p>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-red-50 border-red-200">
                  <CardContent className="pt-6">
                    <Badge variant="destructive" className="mb-3">Pathogenic</Badge>
                    <h4 className="font-bold">병원성</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      이 변이가 질병을 일으킬 가능성이 높습니다.
                      정상 서열에 비해 점수가 크게 낮아졌다는 의미입니다.
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="pt-6">
                    <Badge className="bg-green-500 mb-3">Benign</Badge>
                    <h4 className="font-bold">양성</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      이 변이는 해롭지 않을 가능성이 높습니다.
                      정상 서열과 비슷한 점수를 보입니다.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
                <h4 className="font-bold flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                  신뢰도 (Confidence)
                </h4>
                <p className="mt-2 text-sm">
                  신뢰도는 AI가 자신의 예측을 얼마나 확신하는지를 나타냅니다.
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  <li>• <strong>높은 신뢰도:</strong> AI가 예측을 확신함</li>
                  <li>• <strong>중간 신뢰도:</strong> 추가 분석이 필요할 수 있음</li>
                  <li>• <strong>낮은 신뢰도:</strong> 전문가 검토 권장</li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-bold">ClinVar 비교</h4>
                <p className="text-sm mt-2">
                  ClinVar는 전 세계 연구자들이 변이 정보를 공유하는 데이터베이스입니다.
                  EVO2의 예측과 ClinVar의 임상 데이터를 비교해 볼 수 있습니다!
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Quick Start Summary */}
      <Card className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="text-center">준비 완료!</CardTitle>
          <CardDescription className="text-center text-lg">
            이제 EVO2를 사용해서 DNA 변이를 분석할 준비가 되었습니다
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/variants">
              <Button size="lg" className="w-full sm:w-auto">
                <FlaskConical className="w-5 h-5 mr-2" />
                변이 예측 시작하기
              </Button>
            </Link>
            <Link href="/genes">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <Search className="w-5 h-5 mr-2" />
                유전자 탐색하기
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Footer Note */}
      <div className="text-center text-sm text-muted-foreground py-4">
        <p>
          질문이 있으신가요? 선생님께 문의하거나
          <a href="https://arcinstitute.org/tools/evo" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline ml-1">
            Arc Institute EVO2 공식 페이지
          </a>
          를 방문해 보세요!
        </p>
      </div>
    </div>
  )
}
