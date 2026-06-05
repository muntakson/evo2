'use client'

export const dynamic = 'force-dynamic'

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
  Bug,
  Shield,
  Zap,
  Microscope,
  FlaskConical
} from 'lucide-react'
import Link from 'next/link'
import { GenomeVisualization } from '@/components/phage/GenomeVisualization'

export default function PhageTutorialPage() {
  const [expandedSection, setExpandedSection] = useState<string | null>('intro')

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4 py-8">
        <Badge variant="secondary" className="text-sm px-4 py-1">
          AP Biology - Phage Design Tutorial | 박테리오파지 디자인 튜토리얼
        </Badge>
        <h1 className="text-4xl font-bold text-primary flex items-center justify-center gap-3">
          <Bug className="w-10 h-10" />
          Designing Novel Bacteriophages with EVO2
        </h1>
        <h2 className="text-3xl font-bold text-primary">
          EVO2로 새로운 박테리오파지 디자인하기
        </h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Learn how to use AI to design novel bacteriophage genomes for therapy!
        </p>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          치료용 박테리오파지 유전체를 AI로 디자인하는 방법을 배워보세요!
        </p>
      </div>

      {/* Welcome Card */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-yellow-500" />
            Welcome to Phage Design! | 파지 디자인에 오신 것을 환영합니다!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-lg">
          <p>
            <strong>English:</strong> You&apos;re about to learn how to use <strong>cutting-edge AI technology</strong> to design
            completely new bacteriophage genomes that could be used to fight bacterial infections.
          </p>
          <p>
            <strong>한국어:</strong> 여러분은 지금 <strong>최첨단 AI 기술</strong>을 사용해서
            박테리아 감염을 치료할 수 있는 완전히 새로운 박테리오파지 유전체를 디자인하는 방법을 배우게 됩니다.
          </p>
          <p>
            <strong>EVO2</strong> is a <strong>7 billion parameter</strong> genomic AI model developed by Arc Institute
            that can generate entire phage genomes from scratch!
          </p>
          <p>
            <strong>EVO2</strong>는 Arc Institute에서 개발한 <strong>70억 개의 파라미터</strong>를 가진 거대한 유전체 AI 모델로,
            완전히 새로운 파지 유전체를 생성할 수 있습니다!
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
            <p className="flex items-start gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
              <span>
                <strong>Amazing Fact:</strong> In 2025, scientists used EVO2 to design 16 novel, functional bacteriophages
                that had never existed in nature before! Some even outperformed natural phages.
              </span>
            </p>
            <p className="flex items-start gap-2 mt-2">
              <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
              <span>
                <strong>놀라운 사실:</strong> 2025년, 과학자들은 EVO2를 사용하여 자연에 존재하지 않던
                16개의 새롭고 기능적인 박테리오파지를 디자인했습니다! 일부는 자연 파지보다 더 뛰어났습니다.
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Tutorial Sections */}
      <div className="space-y-4">
        {/* Section 1: What are Bacteriophages? */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('phages')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</span>
                What are Bacteriophages? | 박테리오파지란 무엇인가요?
              </span>
              {expandedSection === 'phages' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'phages' && (
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <p>
                  <strong>English:</strong> Bacteriophages (or &quot;phages&quot; for short) are <strong>viruses that infect bacteria</strong>.
                  They&apos;re the most abundant biological entities on Earth - there are more phages than all other organisms combined!
                </p>
                <p>
                  <strong>한국어:</strong> 박테리오파지(줄여서 &quot;파지&quot;)는 <strong>박테리아를 감염시키는 바이러스</strong>입니다.
                  지구상에서 가장 풍부한 생명체로, 모든 다른 생물을 합친 것보다 많습니다!
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4 my-6">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                  <CardContent className="pt-6 text-center">
                    <Shield className="w-12 h-12 mx-auto text-blue-600 mb-3" />
                    <h4 className="font-bold">Highly Specific</h4>
                    <h4 className="font-bold">매우 특이적</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      Each phage only infects specific bacteria
                    </p>
                    <p className="text-sm text-muted-foreground">
                      각 파지는 특정 박테리아만 감염시킵니다
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                  <CardContent className="pt-6 text-center">
                    <Zap className="w-12 h-12 mx-auto text-green-600 mb-3" />
                    <h4 className="font-bold">Therapeutic Potential</h4>
                    <h4 className="font-bold">치료 잠재력</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      Can treat antibiotic-resistant infections
                    </p>
                    <p className="text-sm text-muted-foreground">
                      항생제 내성 감염을 치료할 수 있습니다
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                  <CardContent className="pt-6 text-center">
                    <Microscope className="w-12 h-12 mx-auto text-purple-600 mb-3" />
                    <h4 className="font-bold">Tiny but Powerful</h4>
                    <h4 className="font-bold">작지만 강력함</h4>
                    <p className="text-sm text-muted-foreground mt-2">
                      Genomes are only ~5,000 letters long
                    </p>
                    <p className="text-sm text-muted-foreground">
                      유전체는 약 5,000글자 길이입니다
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p>
                  <strong>Why are phages important?</strong> With antibiotic resistance becoming a global crisis,
                  phages offer an alternative way to fight bacterial infections. Unlike antibiotics that affect many bacteria,
                  phages can target specific pathogens without harming beneficial bacteria!
                </p>
                <p className="mt-2">
                  <strong>왜 파지가 중요한가요?</strong> 항생제 내성이 전 세계적 위기가 되면서,
                  파지는 박테리아 감염과 싸우는 대안적 방법을 제공합니다. 많은 박테리아에 영향을 주는 항생제와 달리,
                  파지는 유익한 박테리아를 해치지 않고 특정 병원균을 표적으로 삼을 수 있습니다!
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 2: Meet ΦX174 */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('phix174')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold">2</span>
                Meet ΦX174: Our Design Template | ΦX174를 만나보세요
              </span>
              {expandedSection === 'phix174' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'phix174' && (
            <CardContent className="space-y-4">
              <p>
                <strong>English:</strong> ΦX174 (pronounced &quot;phi-X-174&quot;) is a famous bacteriophage that infects E. coli bacteria.
                It&apos;s a perfect template for learning phage design!
              </p>
              <p>
                <strong>한국어:</strong> ΦX174 (파이-엑스-174로 발음)는 대장균을 감염시키는 유명한 박테리오파지입니다.
                파지 디자인을 배우기에 완벽한 템플릿입니다!
              </p>

              <div className="bg-slate-100 rounded-lg p-6 space-y-3">
                <h4 className="font-bold text-lg">ΦX174 Genome Statistics | 유전체 통계</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-muted-foreground">Genome Length | 유전체 길이</div>
                    <div className="font-mono font-bold text-xl">5,386 bp</div>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-muted-foreground">Number of Genes | 유전자 수</div>
                    <div className="font-mono font-bold text-xl">11 genes</div>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-muted-foreground">GC Content</div>
                    <div className="font-mono font-bold text-xl">44.8%</div>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <div className="text-sm text-muted-foreground">Host | 숙주</div>
                    <div className="font-mono font-bold text-xl">E. coli C</div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold">The 11 Genes of ΦX174 | ΦX174의 11개 유전자</h4>
                <div className="grid md:grid-cols-2 gap-2 text-sm">
                  <div className="bg-green-50 border border-green-200 p-2 rounded">
                    <strong>Gene F:</strong> Major capsid protein (외피 단백질)
                  </div>
                  <div className="bg-blue-50 border border-blue-200 p-2 rounded">
                    <strong>Gene G:</strong> Spike protein (스파이크 단백질)
                  </div>
                  <div className="bg-purple-50 border border-purple-200 p-2 rounded">
                    <strong>Gene A:</strong> DNA replication (DNA 복제)
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 p-2 rounded">
                    <strong>Gene J:</strong> DNA packaging (DNA 포장)
                  </div>
                  <div className="bg-pink-50 border border-pink-200 p-2 rounded">
                    <strong>Gene E:</strong> Lysis protein (세포 용해)
                  </div>
                  <div className="bg-orange-50 border border-orange-200 p-2 rounded">
                    <strong>Genes B, C, D, H, K:</strong> Other structural/functional proteins
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="flex items-start gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Historical Significance:</strong> ΦX174 was the first DNA genome ever sequenced (1977)
                    and the first genome synthesized artificially (2003). It&apos;s been a workhorse of molecular biology!
                  </span>
                </p>
                <p className="flex items-start gap-2 mt-2">
                  <Lightbulb className="w-5 h-5 text-yellow-600 mt-1 flex-shrink-0" />
                  <span>
                    <strong>역사적 의의:</strong> ΦX174는 최초로 서열이 밝혀진 DNA 유전체(1977년)이자
                    최초로 인공 합성된 유전체(2003년)입니다. 분자생물학의 일꾼이었습니다!
                  </span>
                </p>
              </div>

              <div className="mt-6">
                <GenomeVisualization />
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 3: How EVO2 Designs Phages */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('evo2-design')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-bold">3</span>
                How EVO2 Designs Novel Phages | EVO2가 파지를 디자인하는 방법
              </span>
              {expandedSection === 'evo2-design' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'evo2-design' && (
            <CardContent className="space-y-4">
              <p>
                <strong>English:</strong> EVO2 is like ChatGPT for DNA! Just as ChatGPT learned to write text by reading billions of sentences,
                EVO2 learned to generate genomes by studying millions of phage sequences.
              </p>
              <p>
                <strong>한국어:</strong> EVO2는 DNA를 위한 ChatGPT와 같습니다! ChatGPT가 수십억 개의 문장을 읽어 글쓰기를 배운 것처럼,
                EVO2는 수백만 개의 파지 서열을 연구하여 유전체 생성을 배웠습니다.
              </p>

              <div className="bg-slate-100 rounded-lg p-6">
                <h4 className="font-bold mb-3">The Design Process | 디자인 과정</h4>
                <ol className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">1</span>
                    <div>
                      <strong>Training:</strong> EVO2 was fine-tuned on 15,000 Microviridae phage genomes
                      <div className="text-sm text-muted-foreground">15,000개의 Microviridae 파지 유전체로 학습</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">2</span>
                    <div>
                      <strong>Prompting:</strong> Scientists give EVO2 the first few nucleotides from ΦX174
                      <div className="text-sm text-muted-foreground">과학자들이 ΦX174의 첫 몇 개 뉴클레오티드를 제공</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">3</span>
                    <div>
                      <strong>Generation:</strong> EVO2 generates the rest of the genome, one letter at a time
                      <div className="text-sm text-muted-foreground">EVO2가 나머지 유전체를 한 글자씩 생성</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">4</span>
                    <div>
                      <strong>Filtering:</strong> Generated genomes are checked for quality and target properties
                      <div className="text-sm text-muted-foreground">생성된 유전체의 품질과 목표 특성을 확인</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm flex-shrink-0">5</span>
                    <div>
                      <strong>Testing:</strong> Promising genomes are synthesized and tested in the lab
                      <div className="text-sm text-muted-foreground">유망한 유전체를 합성하여 실험실에서 테스트</div>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                  <CardContent className="pt-6">
                    <Brain className="w-12 h-12 mx-auto text-blue-600 mb-3" />
                    <h4 className="font-bold text-center">7 Billion Parameters</h4>
                    <h4 className="font-bold text-center">70억 파라미터</h4>
                    <p className="text-sm text-muted-foreground mt-2 text-center">
                      Massive neural network for understanding DNA patterns
                    </p>
                    <p className="text-sm text-muted-foreground text-center">
                      DNA 패턴을 이해하는 거대한 신경망
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                  <CardContent className="pt-6">
                    <Target className="w-12 h-12 mx-auto text-green-600 mb-3" />
                    <h4 className="font-bold text-center">Temperature Control</h4>
                    <h4 className="font-bold text-center">온도 조절</h4>
                    <p className="text-sm text-muted-foreground mt-2 text-center">
                      Adjust randomness (0.7-0.9) to balance novelty and quality
                    </p>
                    <p className="text-sm text-muted-foreground text-center">
                      무작위성(0.7-0.9)을 조정하여 새로움과 품질의 균형
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 4: Design Constraints */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('constraints')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-bold">4</span>
                Design Constraints | 디자인 제약 조건
              </span>
              {expandedSection === 'constraints' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'constraints' && (
            <CardContent className="space-y-4">
              <p>
                Not every genome EVO2 generates will work! Scientists apply filters to select the best candidates.
              </p>
              <p>
                EVO2가 생성하는 모든 유전체가 작동하는 것은 아닙니다! 과학자들은 최적의 후보를 선택하기 위해 필터를 적용합니다.
              </p>

              <div className="space-y-3">
                <Card className="bg-green-50 border-green-200">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      <CheckCircle2 className="w-5 h-5 inline mr-2 text-green-600" />
                      Quality Control | 품질 관리
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div>✓ Length: 4,000-6,000 base pairs (4-6 kb)</div>
                    <div>✓ GC content: 30-65%</div>
                    <div>✓ No long repeats (homopolymers)</div>
                    <div>✓ At least 7 predicted genes matching ΦX174</div>
                    <div className="text-muted-foreground mt-2">
                      These ensure the genome is synthesizable and functional
                    </div>
                    <div className="text-muted-foreground">
                      이들은 유전체가 합성 가능하고 기능적임을 보장합니다
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-blue-50 border-blue-200">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      <Target className="w-5 h-5 inline mr-2 text-blue-600" />
                      Tropism Specificity | 친화성 특이성
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div>✓ Spike protein ≥60% identical to ΦX174</div>
                    <div>✓ Ensures the phage will target E. coli C</div>
                    <div className="text-muted-foreground mt-2">
                      The spike protein determines which bacteria the phage can infect
                    </div>
                    <div className="text-muted-foreground">
                      스파이크 단백질은 파지가 감염할 수 있는 박테리아를 결정합니다
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-purple-50 border-purple-200">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      <Sparkles className="w-5 h-5 inline mr-2 text-purple-600" />
                      Evolutionary Diversity | 진화적 다양성
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div>✓ &lt;95% amino acid identity to natural proteins</div>
                    <div>✓ 10-12 total genes with preserved synteny</div>
                    <div>✓ Novel mutations not found in nature</div>
                    <div className="text-muted-foreground mt-2">
                      We want novel phages, not copies of existing ones!
                    </div>
                    <div className="text-muted-foreground">
                      기존 파지의 복제본이 아닌 새로운 파지를 원합니다!
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <h4 className="font-bold">Success Rate | 성공률</h4>
                <p className="text-sm mt-2">
                  Out of 302 generated genomes tested, 16 were functional (~5% success rate).
                  This shows how challenging genome design is - but EVO2 made it possible!
                </p>
                <p className="text-sm mt-2">
                  테스트된 302개 생성 유전체 중 16개가 기능적이었습니다(약 5% 성공률).
                  이는 유전체 디자인이 얼마나 어려운지 보여줍니다 - 하지만 EVO2가 가능하게 만들었습니다!
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 5: Try it yourself! */}
        <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-transparent">
          <CardHeader
            className="cursor-pointer hover:bg-green-100/50 transition-colors"
            onClick={() => toggleSection('try')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm font-bold">5</span>
                Try It Yourself! | 직접 해보기!
              </span>
              {expandedSection === 'try' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'try' && (
            <CardContent className="space-y-6">
              <p className="text-lg">
                <strong>English:</strong> Ready to design your own bacteriophage? Follow these steps to use the phage design tool!
              </p>
              <p className="text-lg">
                <strong>한국어:</strong> 자신만의 박테리오파지를 디자인할 준비가 되셨나요? 다음 단계를 따라 파지 디자인 도구를 사용하세요!
              </p>

              <div className="bg-white rounded-lg border-2 border-dashed border-green-300 p-6">
                <h4 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Beaker className="w-5 h-5 text-green-600" />
                  Example Parameters | 예제 매개변수
                </h4>

                <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm text-muted-foreground">Prompt Length | 프롬프트 길이</span>
                      <div className="font-mono font-bold">4-9 nucleotides</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Temperature | 온도</span>
                      <div className="font-mono font-bold">0.7 - 0.9</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Expected Length | 예상 길이</span>
                      <div className="font-mono font-bold">~5,400 bp</div>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Target Host | 목표 숙주</span>
                      <div className="font-mono font-bold">E. coli C</div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <h5 className="font-bold">Steps to Design a Phage | 파지 디자인 단계:</h5>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>1. Click &quot;Phage Design&quot; in the navigation menu</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>2. Enter a prompt (e.g., first 6 nucleotides: GAGTTT)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>3. Set temperature to 0.8 for balanced novelty</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>4. Select your desired constraints</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span>5. Click &quot;Generate&quot; and wait for results!</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded p-3">
                  <p className="text-sm">
                    <strong>Note:</strong> This is a simulation for educational purposes. Real phage design requires
                    expensive DNA synthesis and laboratory testing!
                  </p>
                  <p className="text-sm mt-1">
                    <strong>참고:</strong> 이것은 교육 목적의 시뮬레이션입니다. 실제 파지 디자인은
                    비싼 DNA 합성과 실험실 테스트가 필요합니다!
                  </p>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Section 6: Understanding Results */}
        <Card>
          <CardHeader
            className="cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => toggleSection('results')}
          >
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-bold">6</span>
                Understanding Results | 결과 이해하기
              </span>
              {expandedSection === 'results' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CardTitle>
          </CardHeader>
          {expandedSection === 'results' && (
            <CardContent className="space-y-4">
              <p>When EVO2 generates a phage genome, you&apos;ll see several quality metrics:</p>
              <p>EVO2가 파지 유전체를 생성하면 여러 품질 지표를 볼 수 있습니다:</p>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="pt-6">
                    <h4 className="font-bold">Sequence Quality | 서열 품질</h4>
                    <ul className="text-sm mt-2 space-y-1">
                      <li>• Length (should be 4-6 kb)</li>
                      <li>• GC content (30-65%)</li>
                      <li>• No problematic repeats</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="pt-6">
                    <h4 className="font-bold">Predicted Genes | 예측된 유전자</h4>
                    <ul className="text-sm mt-2 space-y-1">
                      <li>• Total gene count (10-12)</li>
                      <li>• Genes matching ΦX174</li>
                      <li>• Novel gene variants</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-purple-50 border-purple-200">
                  <CardContent className="pt-6">
                    <h4 className="font-bold">Tropism Score | 친화성 점수</h4>
                    <ul className="text-sm mt-2 space-y-1">
                      <li>• Spike protein similarity</li>
                      <li>• Host specificity prediction</li>
                      <li>• Target: E. coli C</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-yellow-50 border-yellow-200">
                  <CardContent className="pt-6">
                    <h4 className="font-bold">Novelty Metrics | 새로움 지표</h4>
                    <ul className="text-sm mt-2 space-y-1">
                      <li>• % identity to ΦX174</li>
                      <li>• Unique mutations</li>
                      <li>• Evolutionary distance</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  What Makes a Good Design? | 좋은 디자인의 조건은?
                </h4>
                <ul className="mt-2 space-y-1 text-sm">
                  <li>✓ Passes all quality filters | 모든 품질 필터 통과</li>
                  <li>✓ High spike protein similarity (&gt;60%) | 높은 스파이크 단백질 유사성</li>
                  <li>✓ Novel mutations not in nature | 자연에 없는 새로운 변이</li>
                  <li>✓ Realistic gene architecture | 현실적인 유전자 구조</li>
                </ul>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-bold flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-red-600" />
                  Remember! | 기억하세요!
                </h4>
                <p className="text-sm mt-2">
                  Even genomes that pass all filters might not work in real life! Only lab testing
                  can confirm if a designed phage is truly functional. Science requires experimentation!
                </p>
                <p className="text-sm mt-2">
                  모든 필터를 통과한 유전체도 실제로는 작동하지 않을 수 있습니다! 실험실 테스트만이
                  디자인된 파지가 정말 기능적인지 확인할 수 있습니다. 과학은 실험이 필요합니다!
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Ready to Start */}
      <Card className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="text-center">Ready to Design! | 디자인 준비 완료!</CardTitle>
          <CardDescription className="text-center text-lg">
            You now understand how EVO2 designs novel bacteriophages
          </CardDescription>
          <CardDescription className="text-center text-lg">
            이제 EVO2가 새로운 박테리오파지를 디자인하는 방법을 이해했습니다
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="w-full sm:w-auto" disabled>
              <FlaskConical className="w-5 h-5 mr-2" />
              Start Designing Phages
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto" disabled>
              <BookOpen className="w-5 h-5 mr-2" />
              View Example Designs
            </Button>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-4">
            (Design interface coming soon! | 디자인 인터페이스 곧 출시!)
          </p>
        </CardContent>
      </Card>

      {/* Footer Note */}
      <div className="text-center text-sm text-muted-foreground py-4">
        <p>
          Learn more about this research: |더 자세히 알아보기:
        </p>
        <p className="mt-2">
          <a
            href="https://doi.org/10.1101/2025.09.12.675911"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            &quot;Generative design of novel bacteriophages with genome language models&quot; (King et al., 2025)
          </a>
        </p>
        <p className="mt-2">
          <a
            href="https://arcinstitute.org/tools/evo"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Arc Institute EVO2 Official Page | Arc Institute EVO2 공식 페이지
          </a>
        </p>
      </div>
    </div>
  )
}
