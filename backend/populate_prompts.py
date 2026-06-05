"""
Populate tutorial prompts database with educational examples.

Run this script to seed the prompts table with 10 tutorials.
"""
import asyncio
import json
import aiosqlite

TUTORIAL_PROMPTS = [
    {
        "title": "Tutorial 1: Predict BRCA1 Mutation Effects",
        "description": "Analyze a known pathogenic BRCA1 variant (c.5266dupC) to understand how EVO2 scores deleterious mutations. Compare log-likelihood scores between wild-type and mutant sequences to predict pathogenicity with >90% accuracy.",
        "detailed_description": """## BRCA1 and Hereditary Breast Cancer

**BRCA1** (Breast Cancer gene 1) is a human tumor suppressor gene located on chromosome 17q21.31. First identified in 1994 by Mary-Claire King's laboratory, the BRCA1 protein plays a critical role in **DNA double-strand break repair** through the homologous recombination pathway. When BRCA1 is inactivated by mutation, cells lose the ability to accurately repair damaged DNA, leading to genomic instability and dramatically increased cancer risk.

### Clinical Significance

Women carrying pathogenic BRCA1 mutations face a **55–72% lifetime risk** of developing breast cancer and a **39–46% risk** of ovarian cancer, compared to ~12% and ~1.3% in the general population, respectively. The variant used in this tutorial — **c.5266dupC** (also known as 5382insC) — is one of the three Ashkenazi Jewish founder mutations and accounts for approximately 0.1% of the Ashkenazi population. This frameshift insertion introduces a premature stop codon, producing a truncated, non-functional BRCA1 protein.

### How EVO2 Predicts Pathogenicity

EVO2 is a **genomic foundation model** trained on 9.3 trillion nucleotide tokens spanning all domains of life. Unlike traditional variant classifiers that rely on curated features (conservation scores, protein structure), EVO2 learns the grammar of DNA sequences directly. For variant scoring, the model computes the **log-likelihood** of observing a DNA sequence — essentially measuring how "natural" the sequence appears given the patterns learned during training.

The prediction pipeline works as follows:

1. **Window extraction**: An 8,192 bp window centered on the variant position is fetched from the hg38 reference genome via the UCSC Genome Browser API.
2. **Dual scoring**: EVO2 scores both the reference (wild-type) and variant (mutant) sequences, producing log-likelihood values.
3. **Delta score calculation**: The difference (variant score − reference score) quantifies the predicted functional impact. Negative delta scores indicate the variant reduces sequence fitness.
4. **Threshold classification**: A delta score below **−0.0009178519** (derived from ROC analysis on known BRCA1 variants) classifies the variant as pathogenic.

### What Students Will Learn

- How language model perplexity relates to biological fitness
- The molecular mechanism of frameshift mutations and protein truncation
- How to interpret variant pathogenicity predictions by comparing EVO2 scores with ClinVar clinical annotations
- The concept of **loss-of-function** vs. **gain-of-function** mutations in cancer genetics""",
        "detailed_description_ko": """## BRCA1과 유전성 유방암

**BRCA1** (Breast Cancer gene 1, 유방암 유전자 1)은 인간 염색체 17q21.31에 위치한 종양 억제 유전자이다. 1994년 Mary-Claire King 연구실에서 처음 발견된 BRCA1 단백질은 **상동 재조합 경로를 통한 DNA 이중가닥 절단 복구**에서 핵심적인 역할을 수행한다. BRCA1이 돌연변이에 의해 불활성화되면 세포는 손상된 DNA를 정확하게 복구하는 능력을 상실하여 유전체 불안정성이 발생하고 암 위험이 극적으로 증가한다.

### 임상적 중요성

병원성 BRCA1 돌연변이를 보유한 여성은 **평생 유방암 발생 위험이 55~72%**, **난소암 발생 위험이 39~46%**에 달하며, 이는 일반 인구의 ~12% 및 ~1.3%와 비교된다. 본 튜토리얼에서 사용하는 변이 — **c.5266dupC** (5382insC로도 알려져 있음) — 는 아슈케나지 유대인의 세 가지 창시자 돌연변이 중 하나로, 아슈케나지 인구의 약 0.1%를 차지한다. 이 틀이동(frameshift) 삽입은 조기 종결 코돈을 도입하여 절단된 비기능성 BRCA1 단백질을 생성한다.

### EVO2의 병원성 예측 방법

EVO2는 생명의 모든 도메인에 걸쳐 9.3조 개의 뉴클레오타이드 토큰으로 훈련된 **유전체 기반 모델(genomic foundation model)**이다. 선별된 특성(보존 점수, 단백질 구조)에 의존하는 기존의 변이 분류기와 달리, EVO2는 DNA 서열의 문법을 직접 학습한다. 변이 점수 산정에서 모델은 DNA 서열이 관찰될 **로그 우도(log-likelihood)**를 계산하며, 이는 본질적으로 훈련 중 학습된 패턴을 기준으로 해당 서열이 얼마나 "자연스러운지"를 측정하는 것이다.

예측 파이프라인은 다음과 같이 작동한다:

1. **윈도우 추출**: 변이 위치를 중심으로 8,192 bp 윈도우를 UCSC Genome Browser API를 통해 hg38 참조 유전체에서 가져온다.
2. **이중 점수 산정**: EVO2는 참조(야생형) 서열과 변이(돌연변이) 서열 모두에 점수를 매겨 로그 우도 값을 산출한다.
3. **델타 점수 계산**: 차이값(변이 점수 − 참조 점수)은 예측된 기능적 영향을 정량화한다. 음의 델타 점수는 해당 변이가 서열 적합도를 감소시킨다는 것을 나타낸다.
4. **임계값 분류**: 델타 점수가 **−0.0009178519** 미만(알려진 BRCA1 변이에 대한 ROC 분석에서 도출)이면 해당 변이를 병원성으로 분류한다.

### 학생들이 배울 내용

- 언어 모델의 혼란도(perplexity)가 생물학적 적합도와 어떻게 관련되는지
- 틀이동 돌연변이와 단백질 절단의 분자적 메커니즘
- EVO2 점수와 ClinVar 임상 주석을 비교하여 변이 병원성 예측을 해석하는 방법
- 암 유전학에서 **기능 상실(loss-of-function)** 대 **기능 획득(gain-of-function)** 돌연변이의 개념""",
        "category": "variant_scoring",
        "prompt_type": "score_variant",
        "prompt_sequence": "chr17:43044295:C>CC",
        "prompt_params": json.dumps({
            "chromosome": "chr17",
            "position": 43044295,
            "ref_allele": "C",
            "alt_allele": "CC",
            "gene_symbol": "BRCA1",
            "window_size": 8192
        }),
        "expected_output": "EVO2 should predict this as PATHOGENIC (delta score < -0.0009) because frameshift mutations disrupt protein coding. Students will learn how EVO2 detects loss-of-function variants through sequence likelihood scoring.",
        "difficulty": "beginner",
        "learning_objectives": "Understand variant pathogenicity prediction; Compare EVO2 scores with ClinVar annotations; Learn about frameshift mutations",
        "display_order": 1
    },
    {
        "title": "Tutorial 2: Generate Synthetic Promoters",
        "description": "Use a TATA box consensus sequence as a prompt to generate tissue-specific promoter variants. EVO2 will create novel regulatory sequences that maintain core promoter elements while introducing diversity.",
        "detailed_description": """## Gene Promoters and Transcriptional Regulation

A **promoter** is a region of DNA upstream of a gene that initiates transcription — the first step in gene expression. In eukaryotes, the core promoter typically spans approximately 80 bp surrounding the transcription start site (TSS) and serves as the assembly platform for the **RNA polymerase II preinitiation complex**. The architecture of a promoter determines when, where, and how strongly a gene is expressed.

### Core Promoter Elements

The TATA box, with the consensus sequence **TATAAA**, is the most well-characterized core promoter element, found approximately 25–30 bp upstream of the TSS. Discovered by David Hogness in the 1970s, it is recognized by the **TATA-binding protein (TBP)**, a subunit of the general transcription factor TFIID. However, only about 10–20% of human promoters contain a canonical TATA box; the remainder use alternative elements:

- **Initiator (Inr)**: Overlaps the TSS with the consensus PyPyA+1NT/APyPy
- **CAAT box**: Located ~75 bp upstream, bound by the NF-Y transcription factor
- **GC box**: Rich in CpG dinucleotides, bound by Sp1 family transcription factors
- **Downstream Promoter Element (DPE)**: Found ~30 bp downstream of the TSS in TATA-less promoters

### Synthetic Promoter Design

Synthetic biology increasingly requires custom promoters with predictable expression patterns. Applications include **gene therapy** (tissue-specific expression to avoid off-target effects), **metabolic engineering** (tuning enzyme levels in biosynthetic pathways), and **cell-based therapeutics** (controlling transgene expression in CAR-T cells). Traditional approaches use combinatorial libraries of known regulatory elements, but generative models like EVO2 can create entirely novel promoter sequences that maintain functional architecture.

### How This Tutorial Works

By providing the TATA box consensus (**TATAAA**) as a prompt at temperature 0.75, EVO2 generates 200 bp sequences that extend the promoter region. The model has learned promoter grammar from billions of genomic sequences, so generated outputs tend to include:

- Properly spaced core elements (TATA, Inr, DPE)
- Realistic GC content distributions (CpG islands for housekeeping-like promoters)
- Potential transcription factor binding sites (TFBS)

Students can validate generated promoters computationally using tools like **JASPAR** (TFBS database) or **EPD** (Eukaryotic Promoter Database) to check whether the generated sequences contain recognizable regulatory motifs.

### Applications in Gene Therapy

Tissue-specific promoters are critical for safe gene therapy. For example, liver-specific promoters (using HNF4α binding sites) restrict transgene expression to hepatocytes, while neuron-specific promoters (using CamKII elements) target the central nervous system. EVO2's ability to generate diverse promoter variants could accelerate the discovery of novel tissue-specific regulatory elements.""",
        "detailed_description_ko": """## 유전자 프로모터와 전사 조절

**프로모터**는 유전자 상류에 위치한 DNA 영역으로, 유전자 발현의 첫 번째 단계인 전사를 개시한다. 진핵생물에서 핵심 프로모터는 일반적으로 전사 시작 부위(TSS)를 둘러싼 약 80 bp 영역에 걸쳐 있으며, **RNA 중합효소 II 전개시 복합체(preinitiation complex)**의 조립 플랫폼 역할을 한다. 프로모터의 구조는 유전자가 언제, 어디서, 얼마나 강하게 발현되는지를 결정한다.

### 핵심 프로모터 요소

TATA 상자는 공통 서열 **TATAAA**를 가지며, TSS 상류 약 25~30 bp에 위치하는 가장 잘 특성화된 핵심 프로모터 요소이다. 1970년대 David Hogness에 의해 발견되었으며, 일반 전사인자 TFIID의 소단위인 **TATA 결합 단백질(TBP)**에 의해 인식된다. 그러나 인간 프로모터의 약 10~20%만이 정규 TATA 상자를 포함하며, 나머지는 대안 요소를 사용한다:

- **개시인자(Inr)**: TSS와 겹치며 공통 서열 PyPyA+1NT/APyPy를 가짐
- **CAAT 상자**: 상류 ~75 bp에 위치하며, NF-Y 전사인자가 결합
- **GC 상자**: CpG 이뉴클레오타이드가 풍부하며, Sp1 계열 전사인자가 결합
- **하류 프로모터 요소(DPE)**: TATA 상자가 없는 프로모터에서 TSS 하류 ~30 bp에 위치

### 합성 프로모터 설계

합성생물학은 예측 가능한 발현 패턴을 가진 맞춤형 프로모터를 점점 더 요구하고 있다. 응용 분야에는 **유전자 치료**(표적 외 효과를 피하기 위한 조직 특이적 발현), **대사공학**(생합성 경로에서 효소 수준 조정), 그리고 **세포 기반 치료제**(CAR-T 세포에서 도입 유전자 발현 제어)가 포함된다. 전통적인 접근법은 알려진 조절 요소의 조합 라이브러리를 사용하지만, EVO2와 같은 생성 모델은 기능적 구조를 유지하면서 완전히 새로운 프로모터 서열을 만들 수 있다.

### 본 튜토리얼의 작동 방식

TATA 상자 공통 서열(**TATAAA**)을 온도 0.75의 프롬프트로 제공하면, EVO2는 프로모터 영역을 확장하는 200 bp 서열을 생성한다. 모델은 수십억 개의 유전체 서열에서 프로모터 문법을 학습했으므로, 생성된 출력에는 일반적으로 다음이 포함된다:

- 적절하게 배치된 핵심 요소(TATA, Inr, DPE)
- 현실적인 GC 함량 분포(하우스키핑 유사 프로모터의 CpG 섬)
- 잠재적 전사인자 결합 부위(TFBS)

학생들은 **JASPAR**(TFBS 데이터베이스) 또는 **EPD**(진핵생물 프로모터 데이터베이스)와 같은 도구를 사용하여 생성된 서열에 인식 가능한 조절 모티프가 포함되어 있는지 전산적으로 검증할 수 있다.

### 유전자 치료에서의 응용

조직 특이적 프로모터는 안전한 유전자 치료에 매우 중요하다. 예를 들어, 간 특이적 프로모터(HNF4α 결합 부위 사용)는 도입 유전자 발현을 간세포로 제한하고, 신경세포 특이적 프로모터(CamKII 요소 사용)는 중추신경계를 표적으로 한다. 다양한 프로모터 변이체를 생성하는 EVO2의 능력은 새로운 조직 특이적 조절 요소의 발견을 가속화할 수 있다.""",
        "category": "sequence_generation",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "TATAAA",
        "prompt_params": json.dumps({
            "length": 200,
            "temperature": 0.75,
            "top_k": 50,
            "context": "promoter_generation"
        }),
        "expected_output": "EVO2 generates ~200bp sequences with recognizable promoter elements (TATA box, CAAT box, GC box). Higher GC content suggests neuron-specific promoters. Validate by checking for transcription factor binding sites.",
        "difficulty": "intermediate",
        "learning_objectives": "Learn promoter architecture; Understand regulatory sequence design; Explore gene therapy applications",
        "display_order": 2
    },
    {
        "title": "Tutorial 3: Annotate Woolly Mammoth DNA",
        "description": "Feed EVO2 an ancient DNA sequence from woolly mammoth (Mammuthus primigenius) to demonstrate zero-shot annotation across extinct species. The model identifies genes, regulatory elements, and binding sites without species-specific training.",
        "detailed_description": """## Ancient DNA and the Woolly Mammoth Genome

The **woolly mammoth** (*Mammuthus primigenius*) was a large proboscidean that roamed the Pleistocene steppe-tundra ecosystems of Eurasia and North America, going extinct approximately 4,000 years ago on Wrangel Island. Thanks to exceptional preservation in permafrost, mammoth remains have yielded some of the highest-quality ancient DNA (aDNA) ever recovered, enabling complete nuclear genome reconstruction.

### The Ancient DNA Revolution

Ancient DNA research, pioneered by Svante Pääbo (Nobel Prize 2022), has transformed our understanding of evolution, migration, and extinction. Key milestones include:

- **2006**: First mammoth mitochondrial genome sequenced from permafrost-preserved hair
- **2008**: First draft nuclear genome (~70% coverage) from mammoth bone
- **2015**: Complete high-coverage (30×) mammoth genomes from two specimens
- **2024**: Functional mammoth hemoglobin resurrected and characterized in vitro

The prompt sequence used in this tutorial resembles an **insulin-like peptide** gene, representing the type of coding sequence found in the mammoth genome with high conservation to modern elephants (*Loxodonta africana*).

### Zero-Shot Cross-Species Annotation

Traditional genome annotation pipelines (e.g., Augustus, MAKER) require species-specific gene models or closely related reference genomes. EVO2 takes a radically different approach: having been trained on DNA from **all domains of life**, the model has learned universal patterns of genomic organization — start codons, splice sites, regulatory motifs, codon usage bias — that apply across species, including extinct ones.

When EVO2 receives a mammoth DNA fragment:

1. **Coding region detection**: The model recognizes open reading frames (ORFs) by maintaining the triplet reading frame and codon usage patterns consistent with mammalian genomes.
2. **Splice site identification**: Canonical GT-AG intron boundaries are generated at appropriate positions, reflecting the model's learned understanding of eukaryotic gene structure.
3. **Regulatory element prediction**: Promoter and enhancer-like sequences may appear upstream of coding regions.

### Comparative Genomics with Modern Elephants

The mammoth genome differs from the Asian elephant (*Elephas maximus*) by approximately **1.4 million single-nucleotide changes** (0.6% divergence), reflecting ~6 million years of evolutionary separation. Key mammoth-specific adaptations include:

- **Cold tolerance**: Mutations in *TRPV3* (thermosensation), *SCD* (fat desaturation), and hemoglobin genes
- **Circadian rhythm**: Changes in *PER2* clock gene for Arctic light cycles
- **Mammary gland development**: Modifications in *LALBA* (α-lactalbumin) for calf nutrition

### De-Extinction and Ethical Considerations

The woolly mammoth is the leading candidate for **de-extinction** through genome editing, with companies like Colossal Biosciences aiming to create cold-adapted elephant–mammoth hybrids. EVO2's ability to annotate and extend ancient sequences could aid in identifying the minimal set of edits needed to confer mammoth phenotypes on an elephant genome — a key challenge in synthetic paleogenomics.""",
        "detailed_description_ko": """## 고대 DNA와 털매머드 유전체

**털매머드**(*Mammuthus primigenius*)는 유라시아와 북아메리카의 플라이스토세 스텝-툰드라 생태계를 누빈 대형 장비류로, 약 4,000년 전 브란겔 섬에서 멸종하였다. 영구동토층에서의 탁월한 보존 덕분에 매머드 유해로부터 지금까지 복원된 것 중 최고 품질의 고대 DNA(aDNA)를 확보할 수 있었으며, 완전한 핵 유전체 재구성이 가능해졌다.

### 고대 DNA 혁명

Svante Pääbo(2022년 노벨상 수상)가 개척한 고대 DNA 연구는 진화, 이동, 멸종에 대한 우리의 이해를 혁신적으로 변화시켰다. 주요 이정표는 다음과 같다:

- **2006년**: 영구동토층 보존 털에서 최초의 매머드 미토콘드리아 유전체 서열 분석
- **2008년**: 매머드 뼈에서 최초의 핵 유전체 초안(~70% 커버리지) 확보
- **2015년**: 두 개 표본에서 고커버리지(30×) 매머드 유전체 완성
- **2024년**: 기능성 매머드 헤모글로빈의 시험관 내 부활 및 특성 분석

본 튜토리얼에서 사용하는 프롬프트 서열은 **인슐린 유사 펩타이드** 유전자와 유사하며, 현대 코끼리(*Loxodonta africana*)와 높은 보존성을 보이는 매머드 유전체의 코딩 서열 유형을 대표한다.

### 제로샷 교차 종 주석

기존의 유전체 주석 파이프라인(예: Augustus, MAKER)은 종 특이적 유전자 모델이나 근연 참조 유전체를 필요로 한다. EVO2는 근본적으로 다른 접근법을 취한다: **생명의 모든 도메인**의 DNA로 훈련받은 모델은 시작 코돈, 스플라이스 부위, 조절 모티프, 코돈 사용 편향 등 멸종종을 포함한 모든 종에 적용되는 유전체 조직의 보편적 패턴을 학습하였다.

EVO2가 매머드 DNA 단편을 입력받으면:

1. **코딩 영역 감지**: 모델은 포유류 유전체와 일치하는 삼중 읽기 틀과 코돈 사용 패턴을 유지하면서 개방 읽기 틀(ORF)을 인식한다.
2. **스플라이스 부위 식별**: 정규 GT-AG 인트론 경계가 적절한 위치에 생성되며, 이는 모델이 학습한 진핵생물 유전자 구조에 대한 이해를 반영한다.
3. **조절 요소 예측**: 코딩 영역 상류에 프로모터 및 인핸서 유사 서열이 나타날 수 있다.

### 현대 코끼리와의 비교 유전체학

매머드 유전체는 아시아코끼리(*Elephas maximus*)와 약 **140만 개의 단일 뉴클레오타이드 변화**(0.6% 차이)가 있으며, 이는 약 600만 년의 진화적 분리를 반영한다. 매머드 특이적 적응의 주요 사례는 다음과 같다:

- **내한성**: *TRPV3*(열감각), *SCD*(지방 불포화), 헤모글로빈 유전자의 돌연변이
- **일주기 리듬**: 북극 광주기에 대한 *PER2* 시계 유전자 변화
- **유선 발달**: 송아지 영양을 위한 *LALBA*(α-락트알부민) 변형

### 복원(De-Extinction)과 윤리적 고려사항

털매머드는 유전체 편집을 통한 **복원(de-extinction)**의 최우선 후보이며, Colossal Biosciences와 같은 기업이 내한성 코끼리-매머드 잡종 생성을 목표로 하고 있다. 고대 서열을 주석 처리하고 확장하는 EVO2의 능력은 코끼리 유전체에 매머드 표현형을 부여하는 데 필요한 최소한의 편집 세트를 식별하는 데 도움이 될 수 있으며, 이는 합성 고유전체학(synthetic paleogenomics)의 핵심 과제이다.""",
        "category": "annotation",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "ATGGCCCTGTGGATGCGCCTCCTGCCCCTGCTGGCGCTGCTGGCCCTCTGGGGACCTGACCCAGCCGCAGCCTTTG",
        "prompt_params": json.dumps({
            "length": 500,
            "temperature": 0.6,
            "top_k": 30,
            "context": "cross_species_annotation"
        }),
        "expected_output": "EVO2 extends the sequence while preserving coding structure. Students identify: (1) ATG start codon, (2) Open reading frame continuation, (3) Splice sites if present. Compare with modern elephant genome to study evolution.",
        "difficulty": "advanced",
        "learning_objectives": "De novo genome annotation; Cross-species sequence analysis; Evolutionary genomics",
        "display_order": 3
    },
    {
        "title": "Tutorial 4: CRISPR Guide RNA Design",
        "description": "Generate synthetic CRISPR-Cas9 complexes by prompting EVO2 with a PAM sequence (NGG motif). Design guide RNAs targeting the HBB gene (sickle cell therapy) and evaluate off-target potential via sequence scoring.",
        "detailed_description": """## CRISPR-Cas9: The Gene Editing Revolution

**CRISPR-Cas9** (Clustered Regularly Interspaced Short Palindromic Repeats and CRISPR-associated protein 9) is a revolutionary genome editing technology adapted from a bacterial immune defense system. Discovered in bacteria and archaea as a mechanism to defend against viral infection, it was repurposed for programmable genome editing by Jennifer Doudna and Emmanuelle Charpentier (Nobel Prize in Chemistry, 2020).

### Molecular Mechanism

The CRISPR-Cas9 system consists of two key components:

1. **Cas9 nuclease**: A 1,368-amino-acid protein from *Streptococcus pyogenes* that acts as molecular scissors, creating double-strand breaks (DSBs) in DNA.
2. **Guide RNA (gRNA)**: A ~100-nucleotide RNA molecule containing a 20-nt **spacer sequence** complementary to the target DNA, fused to a **scaffold** that binds Cas9.

Target recognition requires a **Protospacer Adjacent Motif (PAM)** — a short DNA sequence (5′-NGG-3′ for SpCas9) immediately downstream of the target site. The PAM is not part of the guide RNA but is essential for Cas9 binding and cleavage. After the DSB is created, the cell's repair machinery fixes the break via either:

- **Non-Homologous End Joining (NHEJ)**: Error-prone, introduces insertions/deletions (indels) that can knock out genes
- **Homology-Directed Repair (HDR)**: Precise, uses a donor template to introduce specific changes

### Sickle Cell Disease and HBB Gene Editing

**Sickle cell disease (SCD)** is caused by a single nucleotide substitution (A>T) at codon 6 of the **HBB** (β-globin) gene on chromosome 11, changing glutamic acid to valine (E6V). This produces abnormal hemoglobin S (HbS), which polymerizes under low-oxygen conditions, causing red blood cells to adopt a rigid sickle shape.

In December 2023, the FDA approved **Casgevy** (exagamglogene autotemcel), the first CRISPR-based gene therapy for SCD. Rather than correcting the sickle mutation directly, Casgevy disrupts the *BCL11A* erythroid enhancer to reactivate fetal hemoglobin (HbF) production, which does not polymerize with HbS.

### Guide RNA Design Principles

Effective guide RNA design requires balancing **on-target efficiency** (cutting at the intended site) with **off-target specificity** (avoiding cuts elsewhere in the genome). Key considerations include:

- **GC content**: Optimal range of 40–60%; extreme GC content reduces binding efficiency
- **Seed region**: The 8–12 nt PAM-proximal region is most critical for target recognition
- **Self-complementarity**: Avoid sequences that form secondary structures (hairpins)
- **Off-target profile**: Mismatches in positions 1–8 (PAM-distal) are better tolerated than in positions 9–20

### How EVO2 Assists Guide Design

By prompting EVO2 with an HBB gene region sequence near the sickle cell mutation site, the model generates sequence extensions containing potential guide RNA target sites (20-nt sequences adjacent to NGG PAMs). Students can then evaluate each candidate by:

1. Scoring the guide's on-target efficiency using the model's sequence likelihood
2. Checking for off-target sites via BLAST against the human genome
3. Assessing the thermodynamic stability of guide-target hybridization

This approach demonstrates how foundation models can complement traditional bioinformatics tools like **CRISPRscan**, **Benchling**, and **CHOPCHOP** in therapeutic design workflows.""",
        "detailed_description_ko": """## CRISPR-Cas9: 유전자 편집 혁명

**CRISPR-Cas9** (Clustered Regularly Interspaced Short Palindromic Repeats 및 CRISPR-associated protein 9)은 세균 면역 방어 시스템에서 적응한 혁명적인 유전체 편집 기술이다. 바이러스 감염에 대한 방어 메커니즘으로 세균과 고세균에서 발견되었으며, Jennifer Doudna와 Emmanuelle Charpentier에 의해 프로그래밍 가능한 유전체 편집용으로 재활용되었다(2020년 노벨 화학상).

### 분자적 메커니즘

CRISPR-Cas9 시스템은 두 가지 핵심 구성 요소로 이루어진다:

1. **Cas9 뉴클레아제**: *Streptococcus pyogenes* 유래의 1,368개 아미노산으로 구성된 단백질로, 분자 가위 역할을 하여 DNA에 이중가닥 절단(DSB)을 생성한다.
2. **가이드 RNA(gRNA)**: 표적 DNA에 상보적인 20 nt **스페이서 서열**과 Cas9에 결합하는 **스캐폴드**가 융합된 약 100 뉴클레오타이드 RNA 분자이다.

표적 인식에는 **프로토스페이서 인접 모티프(PAM)** — 표적 부위 바로 하류의 짧은 DNA 서열(SpCas9의 경우 5′-NGG-3′)이 필요하다. PAM은 가이드 RNA의 일부가 아니지만 Cas9 결합 및 절단에 필수적이다. DSB가 생성된 후, 세포의 복구 기전이 다음 중 하나의 방식으로 절단을 수복한다:

- **비상동 말단 결합(NHEJ)**: 오류가 발생하기 쉬우며, 유전자를 녹아웃시킬 수 있는 삽입/결실(indel)을 도입
- **상동성 지향 복구(HDR)**: 정밀하며, 공여 주형을 사용하여 특정 변화를 도입

### 겸상적혈구병과 HBB 유전자 편집

**겸상적혈구병(SCD)**은 11번 염색체의 **HBB**(β-글로빈) 유전자 코돈 6에서의 단일 뉴클레오타이드 치환(A>T)에 의해 발생하며, 글루탐산이 발린으로 변경된다(E6V). 이는 비정상 헤모글로빈 S(HbS)를 생성하며, 저산소 조건에서 중합되어 적혈구가 단단한 낫 모양을 취하게 한다.

2023년 12월, FDA는 SCD에 대한 최초의 CRISPR 기반 유전자 치료제인 **Casgevy**(exagamglogene autotemcel)를 승인하였다. 겸상 돌연변이를 직접 교정하는 대신, Casgevy는 *BCL11A* 적혈구 인핸서를 파괴하여 HbS와 중합되지 않는 태아 헤모글로빈(HbF) 생산을 재활성화한다.

### 가이드 RNA 설계 원칙

효과적인 가이드 RNA 설계에는 **표적 효율성**(의도된 부위에서의 절단)과 **비표적 특이성**(유전체 다른 곳에서의 절단 회피) 사이의 균형이 필요하다. 주요 고려사항은 다음과 같다:

- **GC 함량**: 최적 범위 40~60%; 극단적인 GC 함량은 결합 효율을 저하시킴
- **시드 영역**: 8~12 nt PAM 근위 영역이 표적 인식에 가장 중요
- **자기 상보성**: 이차 구조(헤어핀)를 형성하는 서열 회피
- **비표적 프로파일**: 위치 1~8(PAM 원위)의 미스매치가 위치 9~20보다 더 잘 허용됨

### EVO2의 가이드 설계 지원 방법

겸상적혈구 돌연변이 부위 근처의 HBB 유전자 영역 서열로 EVO2를 프롬프팅하면, 모델은 잠재적 가이드 RNA 표적 부위(NGG PAM에 인접한 20 nt 서열)를 포함하는 서열 확장을 생성한다. 학생들은 각 후보를 다음과 같이 평가할 수 있다:

1. 모델의 서열 우도를 사용하여 가이드의 표적 효율성 점수 산정
2. 인간 유전체에 대한 BLAST를 통한 비표적 부위 확인
3. 가이드-표적 혼성화의 열역학적 안정성 평가

이 접근법은 기반 모델이 **CRISPRscan**, **Benchling**, **CHOPCHOP** 등 기존 생물정보학 도구를 어떻게 보완할 수 있는지를 치료 설계 워크플로우에서 보여준다.""",
        "category": "design",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "GTGAGGAAGAGG",
        "prompt_params": json.dumps({
            "length": 120,
            "temperature": 0.8,
            "top_k": 40,
            "context": "crispr_guide_design"
        }),
        "expected_output": "EVO2 generates sequences containing NGG PAM motifs and 20bp guide regions. Students score each candidate guide against the human genome to predict off-target binding (high score = low off-target risk).",
        "difficulty": "advanced",
        "learning_objectives": "CRISPR mechanism; Guide RNA design principles; Off-target prediction; Gene editing safety",
        "display_order": 4
    },
    {
        "title": "Tutorial 5: Gene Essentiality in E. coli",
        "description": "Analyze nucleotide-resolution essentiality in bacterial genomes by mutating the essential dnaA gene (DNA replication initiator). Score sequential mutations to predict fitness impacts and understand evolutionary constraints.",
        "detailed_description": """## Essential Genes and the Minimal Genome

An **essential gene** is one whose loss-of-function is lethal to an organism under standard growth conditions. In *Escherichia coli*, approximately **303 genes** (out of ~4,300 total) are classified as essential, representing the minimal genetic toolkit required for bacterial life. Understanding gene essentiality is fundamental to microbiology, antibiotic development, and synthetic biology.

### The dnaA Gene: Master Regulator of Replication

**dnaA** encodes the **DnaA protein**, the initiator of chromosomal DNA replication in nearly all bacteria. DnaA is a 52-kDa AAA+ ATPase that binds to the origin of replication (*oriC*) and catalyzes the local unwinding of the DNA duplex, allowing the replication machinery (replisome) to assemble.

The DnaA protein recognizes specific 9-bp sequences called **DnaA boxes** (consensus: 5′-TTATCCACA-3′) clustered within *oriC*. The replication initiation process involves:

1. **ATP-DnaA binding**: 20–30 DnaA-ATP molecules cooperatively bind DnaA boxes in *oriC*
2. **DNA unwinding**: DnaA destabilizes the AT-rich DNA unwinding element (DUE), creating a single-stranded bubble
3. **Helicase loading**: DnaB helicase is loaded onto the single-stranded DNA by DnaC loader protein
4. **Replisome assembly**: DNA polymerase III holoenzyme and other factors assemble at the replication fork

Because DnaA is **absolutely essential** for cell viability, even conservative amino acid changes at critical residues (ATP-binding pocket, DNA-binding domain) can be lethal.

### Fitness Landscapes and Evolutionary Constraints

A **fitness landscape** is a conceptual map relating genotype to organismal fitness. For essential genes like *dnaA*, the fitness landscape is characterized by:

- **Deep valleys**: Mutations at catalytic residues (e.g., Walker A/B motifs for ATP hydrolysis) cause complete loss of function
- **Shallow ridges**: Synonymous mutations that preserve amino acid sequence are generally tolerated
- **Epistatic interactions**: The effect of one mutation depends on the presence of others

EVO2 captures these fitness landscapes implicitly through its training on diverse bacterial genomes. By scoring mutations across the *dnaA* gene, the model reveals which positions are under the strongest **purifying selection** (natural selection against deleterious mutations).

### Connections to Antibiotic Research

Because essential genes encode proteins critical for survival, they are prime targets for **antibiotic development**. DnaA has been explored as a drug target because:

- It has no human homolog (reducing toxicity concerns)
- Its structure is well-characterized (X-ray crystallography)
- Small-molecule inhibitors have been identified in screening campaigns

Understanding the fitness effects of *dnaA* mutations via EVO2 scoring could help identify the most functionally constrained protein surfaces — the regions most likely to be effective drug targets, since bacteria cannot easily evolve resistance mutations at these positions.

### The Keio Collection and Experimental Validation

The gold standard for *E. coli* essential gene identification is the **Keio Collection**, a systematic single-gene knockout library covering 3,985 genes. Created by Hirotada Mori's laboratory in 2006, it confirmed 303 essential genes by demonstrating that their deletion constructs could not be recovered as viable colonies. Students can compare EVO2's predicted fitness effects against this experimental dataset to evaluate the model's accuracy on bacterial genomes.""",
        "detailed_description_ko": """## 필수 유전자와 최소 유전체

**필수 유전자**란 표준 성장 조건에서 기능 상실이 생물에 치명적인 유전자를 말한다. *Escherichia coli*에서는 전체 ~4,300개 유전자 중 약 **303개 유전자**가 필수로 분류되며, 이는 세균 생명에 필요한 최소한의 유전적 도구 세트를 나타낸다. 유전자 필수성의 이해는 미생물학, 항생제 개발, 합성생물학의 기본이 된다.

### dnaA 유전자: 복제의 마스터 조절자

**dnaA**는 거의 모든 세균에서 염색체 DNA 복제의 개시자인 **DnaA 단백질**을 암호화한다. DnaA는 52 kDa의 AAA+ ATPase로, 복제 기원(*oriC*)에 결합하여 DNA 이중나선의 국소적 풀림을 촉매하며, 복제 기구(리프리솜)의 조립을 가능하게 한다.

DnaA 단백질은 *oriC* 내에 클러스터를 이루는 **DnaA 상자**(공통 서열: 5′-TTATCCACA-3′)라 불리는 특정 9 bp 서열을 인식한다. 복제 개시 과정은 다음과 같다:

1. **ATP-DnaA 결합**: 20~30개의 DnaA-ATP 분자가 *oriC*의 DnaA 상자에 협동적으로 결합
2. **DNA 풀림**: DnaA가 AT 풍부 DNA 풀림 요소(DUE)를 불안정화시켜 단일가닥 버블 생성
3. **헬리카아제 로딩**: DnaC 로더 단백질에 의해 DnaB 헬리카아제가 단일가닥 DNA에 로딩
4. **리프리솜 조립**: DNA 중합효소 III 홀로효소 및 기타 인자들이 복제 포크에서 조립

DnaA는 세포 생존에 **절대적으로 필수**이므로, 핵심 잔기(ATP 결합 포켓, DNA 결합 도메인)에서의 보존적 아미노산 변화조차도 치명적일 수 있다.

### 적합도 지형과 진화적 제약

**적합도 지형(fitness landscape)**은 유전자형을 생물체의 적합도와 연결하는 개념적 지도이다. *dnaA*와 같은 필수 유전자의 적합도 지형은 다음과 같은 특징을 보인다:

- **깊은 골짜기**: 촉매 잔기(예: ATP 가수분해를 위한 Walker A/B 모티프)의 돌연변이는 완전한 기능 상실을 야기
- **얕은 능선**: 아미노산 서열을 보존하는 동의 돌연변이는 일반적으로 허용됨
- **상위성 상호작용**: 하나의 돌연변이 효과가 다른 돌연변이의 존재에 따라 달라짐

EVO2는 다양한 세균 유전체에 대한 훈련을 통해 이러한 적합도 지형을 암묵적으로 포착한다. *dnaA* 유전자 전반에 걸쳐 돌연변이에 점수를 매김으로써, 모델은 어떤 위치가 가장 강한 **순화 선택**(유해 돌연변이에 대한 자연선택)을 받고 있는지 드러낸다.

### 항생제 연구와의 연관성

필수 유전자는 생존에 핵심적인 단백질을 암호화하므로, **항생제 개발**의 주요 표적이다. DnaA가 약물 표적으로 탐구되는 이유는 다음과 같다:

- 인간 상동체가 없어 독성 우려가 감소
- 구조가 잘 특성화되어 있음(X선 결정학)
- 스크리닝 캠페인에서 소분자 억제제가 확인됨

EVO2 점수 산정을 통해 *dnaA* 돌연변이의 적합도 효과를 이해하면 기능적으로 가장 제약이 큰 단백질 표면을 식별하는 데 도움이 될 수 있다 — 이러한 위치에서 세균이 내성 돌연변이를 쉽게 진화시킬 수 없으므로 효과적인 약물 표적이 될 가능성이 가장 높은 영역이다.

### Keio 컬렉션과 실험적 검증

*E. coli* 필수 유전자 식별의 표준은 3,985개 유전자를 포괄하는 체계적 단일 유전자 녹아웃 라이브러리인 **Keio 컬렉션**이다. 2006년 Hirotada Mori 연구실에서 제작되었으며, 결실 구조물이 생존 가능한 콜로니로 회수될 수 없음을 입증하여 303개의 필수 유전자를 확인하였다. 학생들은 세균 유전체에 대한 모델의 정확도를 평가하기 위해 EVO2의 예측 적합도 효과를 이 실험 데이터세트와 비교할 수 있다.""",
        "category": "variant_scoring",
        "prompt_type": "score_variant",
        "prompt_sequence": "chr_Ecoli:3919036:A>T",
        "prompt_params": json.dumps({
            "chromosome": "chr_Ecoli",
            "position": 3919036,
            "ref_allele": "A",
            "alt_allele": "T",
            "gene_symbol": "dnaA",
            "organism": "Escherichia_coli",
            "window_size": 8192
        }),
        "expected_output": "Essential gene mutations show highly negative delta scores (< -0.002) indicating strong purifying selection. Students learn why certain genes cannot tolerate variation and how EVO2 captures evolutionary constraints.",
        "difficulty": "intermediate",
        "learning_objectives": "Gene essentiality; Fitness landscape analysis; Bacterial genetics; Purifying selection",
        "display_order": 5
    },
    {
        "title": "Tutorial 6: Protein Coding Sequence Completion",
        "description": "Provide EVO2 with a partial open reading frame (ORF) from the TP53 tumor suppressor gene. The model autocompletes to full coding-rich sequences up to 1000bp, maintaining codon structure and avoiding early stop codons.",
        "detailed_description": """## TP53: The Guardian of the Genome

**TP53** (Tumor Protein P53) is the most frequently mutated gene in human cancers, altered in approximately **50% of all human tumors**. Located on chromosome 17p13.1, it encodes the p53 transcription factor — a 393-amino-acid protein that serves as the cell's master regulator of the DNA damage response. The p53 protein has been called the **"Guardian of the Genome"** because it coordinates the cellular decision between DNA repair, cell cycle arrest, and programmed cell death (apoptosis) in response to genotoxic stress.

### Structure and Function of p53

The p53 protein contains several functional domains:

- **Transactivation domain (TAD)**: Residues 1–61, activates transcription of target genes
- **Proline-rich region**: Residues 64–92, involved in apoptosis signaling
- **DNA-binding domain (DBD)**: Residues 102–292, binds specific DNA response elements; this domain harbors **>95% of cancer-associated missense mutations**
- **Tetramerization domain**: Residues 323–356, p53 functions as a homotetramer
- **C-terminal regulatory domain**: Residues 364–393, post-translational modification sites

When activated by DNA damage, p53 induces expression of genes controlling:
- **Cell cycle arrest**: *CDKN1A* (p21) inhibits cyclin-dependent kinases
- **DNA repair**: *GADD45* facilitates nucleotide excision repair
- **Apoptosis**: *BAX*, *PUMA*, *NOXA* trigger mitochondrial outer membrane permeabilization

### Open Reading Frames and Codon Structure

An **open reading frame (ORF)** is a continuous stretch of codons that begins with a start codon (ATG) and ends with a stop codon (TAA, TAG, or TGA). In the standard genetic code, there are 64 possible codons encoding 20 amino acids plus 3 stop signals. The non-random usage of synonymous codons — termed **codon usage bias** — varies between organisms and even between genes within the same organism, reflecting tRNA abundance and translational selection.

### How EVO2 Performs Sequence Completion

When provided with the first ~100 bp of the TP53 coding sequence (beginning at the ATG start codon in exon 2), EVO2 extends the sequence by predicting the most likely subsequent nucleotides. Because the model has learned the statistical patterns of coding sequences from training data spanning all domains of life, it naturally:

1. **Maintains the reading frame**: Generated codons align with the triplet reading frame established by the initial ATG
2. **Preserves codon usage bias**: The frequency of synonymous codons matches mammalian patterns (e.g., preferring C/G at wobble positions)
3. **Avoids premature stop codons**: The model implicitly learns that stop codons (TAA/TAG/TGA) should not appear within coding regions
4. **Generates functional motifs**: Extended sequences may contain recognizable protein domain signatures

### Downstream Analysis

Students can take EVO2-generated sequences and perform:

- **Translation**: Convert to amino acid sequence using the standard genetic code
- **BLAST search**: Compare against the NCBI protein database to find homologous proteins
- **Domain prediction**: Use InterProScan or Pfam to identify conserved protein domains
- **Structure prediction**: Submit to AlphaFold2 to visualize the predicted 3D protein structure

### Cancer Genomics Context

Understanding TP53 mutations is crucial for clinical oncology. The **IARC TP53 Database** catalogs over 30,000 somatic mutations found in human tumors. Hotspot mutations cluster in the DNA-binding domain — particularly at codons R175, G245, R248, R249, R273, and R282 — which either disrupt DNA contact (contact mutants) or destabilize the protein fold (structural mutants). This tutorial demonstrates how generative models can learn the constraints that maintain coding potential, the very constraints that cancer mutations violate.""",
        "detailed_description_ko": """## TP53: 유전체의 수호자

**TP53** (Tumor Protein P53, 종양 단백질 P53)은 인간 암에서 가장 빈번하게 돌연변이되는 유전자로, **모든 인간 종양의 약 50%**에서 변이가 발견된다. 염색체 17p13.1에 위치하며, DNA 손상 반응의 마스터 조절자 역할을 하는 393개 아미노산의 p53 전사인자를 암호화한다. p53 단백질은 유전독성 스트레스에 대한 반응으로 DNA 복구, 세포 주기 정지, 프로그램된 세포 사멸(세포자멸사) 사이의 세포 결정을 조율하기 때문에 **"유전체의 수호자(Guardian of the Genome)"**라 불린다.

### p53의 구조와 기능

p53 단백질은 여러 기능 도메인을 포함한다:

- **전사활성화 도메인(TAD)**: 잔기 1~61, 표적 유전자의 전사를 활성화
- **프롤린 풍부 영역**: 잔기 64~92, 세포자멸사 신호 전달에 관여
- **DNA 결합 도메인(DBD)**: 잔기 102~292, 특정 DNA 반응 요소에 결합; 이 도메인에 **암 관련 미스센스 돌연변이의 95% 이상**이 위치
- **사량체화 도메인**: 잔기 323~356, p53는 동종사량체로 기능
- **C-말단 조절 도메인**: 잔기 364~393, 번역 후 변형 부위

DNA 손상에 의해 활성화되면, p53는 다음을 제어하는 유전자의 발현을 유도한다:
- **세포 주기 정지**: *CDKN1A*(p21)가 사이클린 의존성 키나아제를 억제
- **DNA 복구**: *GADD45*가 뉴클레오타이드 절제 복구를 촉진
- **세포자멸사**: *BAX*, *PUMA*, *NOXA*가 미토콘드리아 외막 투과를 유발

### 개방 읽기 틀과 코돈 구조

**개방 읽기 틀(ORF)**은 시작 코돈(ATG)으로 시작하여 종결 코돈(TAA, TAG 또는 TGA)으로 끝나는 연속적인 코돈 스트레치이다. 표준 유전 코드에서는 64개의 가능한 코돈이 20개의 아미노산과 3개의 종결 신호를 암호화한다. 동의 코돈의 비무작위 사용 — **코돈 사용 편향**이라 불리는 — 은 생물체 간에, 심지어 같은 생물체 내 유전자 간에도 다양하며, tRNA 풍부도와 번역 선택을 반영한다.

### EVO2의 서열 완성 방법

TP53 코딩 서열의 첫 ~100 bp(엑손 2의 ATG 시작 코돈에서 시작)가 제공되면, EVO2는 가장 가능성 높은 후속 뉴클레오타이드를 예측하여 서열을 확장한다. 모델이 생명의 모든 도메인에 걸친 훈련 데이터에서 코딩 서열의 통계적 패턴을 학습했으므로, 자연스럽게 다음을 수행한다:

1. **읽기 틀 유지**: 생성된 코돈이 초기 ATG에 의해 확립된 삼중 읽기 틀과 정렬
2. **코돈 사용 편향 보존**: 동의 코돈의 빈도가 포유류 패턴과 일치(예: 워블 위치에서 C/G 선호)
3. **조기 종결 코돈 회피**: 모델은 종결 코돈(TAA/TAG/TGA)이 코딩 영역 내에 나타나지 않아야 함을 암묵적으로 학습
4. **기능적 모티프 생성**: 확장된 서열에 인식 가능한 단백질 도메인 시그니처가 포함될 수 있음

### 하류 분석

학생들은 EVO2가 생성한 서열을 가지고 다음 분석을 수행할 수 있다:

- **번역**: 표준 유전 코드를 사용하여 아미노산 서열로 변환
- **BLAST 검색**: NCBI 단백질 데이터베이스와 비교하여 상동 단백질 발견
- **도메인 예측**: InterProScan 또는 Pfam을 사용하여 보존된 단백질 도메인 식별
- **구조 예측**: AlphaFold2에 제출하여 예측된 3D 단백질 구조 시각화

### 암 유전체학 맥락

TP53 돌연변이의 이해는 임상 종양학에 매우 중요하다. **IARC TP53 데이터베이스**는 인간 종양에서 발견된 30,000건 이상의 체세포 돌연변이를 수록하고 있다. 핫스팟 돌연변이는 DNA 결합 도메인에 집중되며 — 특히 코돈 R175, G245, R248, R249, R273, R282에서 — DNA 접촉을 파괴(접촉 돌연변이체)하거나 단백질 폴딩을 불안정화(구조적 돌연변이체)한다. 본 튜토리얼은 생성 모델이 코딩 잠재력을 유지하는 제약 — 암 돌연변이가 위반하는 바로 그 제약 — 을 어떻게 학습할 수 있는지 보여준다.""",
        "category": "sequence_generation",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "ATGGAGGAGCCGCAGTCAGATCCTAGCGTCGAGCCCCCTCTGAGTCAGGAAACATTTTCAGACCTATGGAAACTACTTCCTGAAAACAACGTTCTGTCCCCCTTGCC",
        "prompt_params": json.dumps({
            "length": 1000,
            "temperature": 0.7,
            "top_k": 50,
            "context": "orf_completion"
        }),
        "expected_output": "EVO2 extends the ORF while maintaining triplet reading frame. Students translate the sequence to protein, visualize 3D structure (AlphaFold), and analyze functional domains. High-quality completions avoid stop codons for >900bp.",
        "difficulty": "intermediate",
        "learning_objectives": "Open reading frames; Codon usage; Protein structure prediction; Tumor suppressor function",
        "display_order": 6
    },
    {
        "title": "Tutorial 7: Noncoding Variant Pathogenicity",
        "description": "Build EVO2 embeddings for a noncoding indel in the BRCA1 promoter region. Train a simple logistic regression classifier on delta scores to distinguish pathogenic from benign regulatory variants, outperforming conservation-based methods.",
        "detailed_description": """## The Noncoding Genome: Beyond Protein-Coding Regions

Only approximately **1.5%** of the human genome encodes proteins, yet genome-wide association studies (GWAS) have revealed that **>90% of disease-associated variants** fall in noncoding regions. These variants can disrupt **promoters**, **enhancers**, **silencers**, **insulators**, **5′ and 3′ untranslated regions (UTRs)**, and **long noncoding RNAs (lncRNAs)**, affecting gene regulation rather than protein structure. Interpreting the pathogenicity of noncoding variants remains one of the greatest challenges in human genetics.

### The 5′ UTR of BRCA1

The **5′ untranslated region** (5′ UTR) of a gene is the mRNA segment between the transcription start site and the translation initiation codon (AUG). Though not translated into protein, the 5′ UTR plays critical roles in:

- **Translation efficiency**: Secondary structures (e.g., hairpins) and upstream ORFs (uORFs) regulate ribosome scanning
- **mRNA stability**: Sequence motifs and RNA-binding protein sites control mRNA half-life
- **Localization**: Zip codes direct mRNA to specific subcellular compartments

The BRCA1 5′ UTR variant in this tutorial (chr17:43125360, CAG>C deletion) removes two nucleotides from a regulatory region, potentially disrupting transcription factor binding or mRNA folding. Such regulatory variants can reduce BRCA1 expression without altering the protein sequence, contributing to cancer risk through **haploinsufficiency**.

### Challenges in Noncoding Variant Interpretation

Unlike coding variants (where missense, nonsense, and frameshift effects are well understood), noncoding variants present interpretation challenges:

- **No universal genetic code**: There is no simple codon-to-amino-acid mapping for regulatory sequences
- **Context dependence**: The same variant may be pathogenic in one tissue but benign in another, depending on which transcription factors are expressed
- **Combinatorial regulation**: Most genes are regulated by multiple enhancers, any one of which may compensate for loss of another
- **Experimental validation**: Functional assays (reporter assays, CRISPR interference) are expensive and time-consuming

### Existing Computational Tools

Several tools attempt to predict noncoding variant effects:

| Tool | Method | Key Feature |
|------|--------|-------------|
| **CADD** | Ensemble of conservation + functional annotations | Integrates 63 features, widely used |
| **REVEL** | Ensemble of 13 individual tools | Optimized for missense variants |
| **Eigen** | Unsupervised spectral approach | No labeled training data required |
| **LINSIGHT** | Fitness-based model | Estimates probability of negative selection |
| **DeepSEA** | Deep learning on chromatin profiles | Predicts regulatory chromatin effects |

### EVO2's Advantage for Noncoding Variants

EVO2 scores noncoding variants using the same log-likelihood framework as coding variants, but the signal is typically **subtler**. Delta scores for noncoding variants typically range from −0.0005 to −0.0015, compared to −0.001 to −0.005 for coding loss-of-function variants. Despite this, EVO2 has shown strong performance because:

1. **It learns regulatory grammar**: The model captures motifs, spacing rules, and combinatorial logic of transcription factor binding
2. **It considers long-range context**: The 8,192 bp window captures distant regulatory elements that traditional tools miss
3. **It is unsupervised**: No curated variant labels are needed for training, avoiding ascertainment bias

### Student Exercise: Building a Classifier

Students build a simple **logistic regression classifier** using EVO2 delta scores as features to classify variants as pathogenic or benign. This exercise teaches:

- Feature engineering from model outputs
- Train/test split methodology and cross-validation
- ROC curve analysis and the area under the curve (AUC) metric
- How machine learning models handle class imbalance (most variants are benign)""",
        "detailed_description_ko": """## 비코딩 유전체: 단백질 코딩 영역을 넘어서

인간 유전체의 약 **1.5%**만이 단백질을 암호화하지만, 전장 유전체 연관 분석(GWAS)에 따르면 **질병 관련 변이의 90% 이상**이 비코딩 영역에 위치한다. 이러한 변이는 **프로모터**, **인핸서**, **사일렌서**, **인슐레이터**, **5′ 및 3′ 비번역 영역(UTR)**, **긴 비코딩 RNA(lncRNA)**를 파괴하여 단백질 구조가 아닌 유전자 조절에 영향을 미칠 수 있다. 비코딩 변이의 병원성 해석은 인간 유전학에서 가장 큰 과제 중 하나로 남아 있다.

### BRCA1의 5′ UTR

유전자의 **5′ 비번역 영역**(5′ UTR)은 전사 시작 부위와 번역 개시 코돈(AUG) 사이의 mRNA 구간이다. 단백질로 번역되지는 않지만, 5′ UTR은 다음과 같은 핵심 역할을 수행한다:

- **번역 효율**: 이차 구조(예: 헤어핀)와 상류 ORF(uORF)가 리보솜 스캐닝을 조절
- **mRNA 안정성**: 서열 모티프와 RNA 결합 단백질 부위가 mRNA 반감기를 제어
- **국소화**: 우편번호(zip code)가 mRNA를 특정 세포 내 구획으로 유도

본 튜토리얼의 BRCA1 5′ UTR 변이(chr17:43125360, CAG>C 결실)는 조절 영역에서 두 개의 뉴클레오타이드를 제거하며, 전사인자 결합이나 mRNA 폴딩을 파괴할 수 있다. 이러한 조절 변이는 단백질 서열을 변경하지 않으면서 BRCA1 발현을 감소시킬 수 있으며, **반수체 부전(haploinsufficiency)**을 통해 암 위험에 기여한다.

### 비코딩 변이 해석의 과제

코딩 변이(미스센스, 넌센스, 틀이동 효과가 잘 이해되는)와 달리, 비코딩 변이는 해석상의 과제를 제시한다:

- **보편적 유전 코드 부재**: 조절 서열에 대한 코돈-아미노산 매핑과 같은 단순한 방법이 없음
- **문맥 의존성**: 동일한 변이가 어떤 전사인자가 발현되는지에 따라 한 조직에서는 병원성이고 다른 조직에서는 양성일 수 있음
- **조합적 조절**: 대부분의 유전자는 여러 인핸서에 의해 조절되며, 하나의 상실을 다른 것이 보상할 수 있음
- **실험적 검증**: 기능 분석(리포터 분석, CRISPR 간섭)이 비용이 많이 들고 시간이 소요됨

### 기존 전산 도구

여러 도구가 비코딩 변이 효과를 예측하려 시도한다:

| 도구 | 방법 | 주요 특징 |
|------|------|----------|
| **CADD** | 보존도 + 기능적 주석의 앙상블 | 63개 특성을 통합, 광범위하게 사용됨 |
| **REVEL** | 13개 개별 도구의 앙상블 | 미스센스 변이에 최적화 |
| **Eigen** | 비지도 스펙트럴 접근법 | 레이블링된 훈련 데이터 불필요 |
| **LINSIGHT** | 적합도 기반 모델 | 음의 선택 확률 추정 |
| **DeepSEA** | 크로마틴 프로파일에 대한 딥러닝 | 조절 크로마틴 효과 예측 |

### 비코딩 변이에 대한 EVO2의 장점

EVO2는 코딩 변이와 동일한 로그 우도 프레임워크를 사용하여 비코딩 변이에 점수를 매기지만, 신호는 일반적으로 **더 미묘하다**. 비코딩 변이의 델타 점수는 일반적으로 −0.0005에서 −0.0015 범위이며, 코딩 기능 상실 변이의 −0.001에서 −0.005와 비교된다. 그럼에도 불구하고 EVO2가 강력한 성능을 보이는 이유는 다음과 같다:

1. **조절 문법 학습**: 모델은 전사인자 결합의 모티프, 간격 규칙, 조합 논리를 포착
2. **장거리 문맥 고려**: 8,192 bp 윈도우가 기존 도구가 놓치는 원거리 조절 요소를 포착
3. **비지도 학습**: 훈련에 선별된 변이 레이블이 필요하지 않아 확인 편향을 회피

### 학생 실습: 분류기 구축

학생들은 EVO2 델타 점수를 특성으로 사용하여 변이를 병원성 또는 양성으로 분류하는 간단한 **로지스틱 회귀 분류기**를 구축한다. 이 실습에서 배우는 내용:

- 모델 출력으로부터의 특성 공학
- 훈련/테스트 분할 방법론과 교차 검증
- ROC 곡선 분석과 곡선 아래 면적(AUC) 지표
- 머신러닝 모델이 클래스 불균형(대부분의 변이가 양성)을 처리하는 방법""",
        "category": "variant_scoring",
        "prompt_type": "score_variant",
        "prompt_sequence": "chr17:43125360:CAG>C",
        "prompt_params": json.dumps({
            "chromosome": "chr17",
            "position": 43125360,
            "ref_allele": "CAG",
            "alt_allele": "C",
            "gene_symbol": "BRCA1",
            "region": "5_UTR",
            "window_size": 8192
        }),
        "expected_output": "Noncoding variants show subtler delta scores (-0.0005 to -0.0015). Students compare EVO2 predictions with CADD, REVEL, and Eigen scores. Learn how regulatory mutations affect gene expression without changing protein sequence.",
        "difficulty": "advanced",
        "learning_objectives": "Noncoding variant interpretation; Regulatory elements; Machine learning classification; Variant effect prediction tools",
        "display_order": 7
    },
    {
        "title": "Tutorial 8: Prokaryotic Genome Design",
        "description": "Generate a synthetic prokaryotic genome using a mitochondrial ATP synthase prompt. EVO2 creates genome-scale sequences (up to 50kb) with bacterial gene architecture: operons, promoters, ribosome binding sites, and terminator hairpins.",
        "detailed_description": """## Synthetic Genomics: Building Life from Scratch

**Synthetic genomics** is the field of designing and constructing entire genomes from chemically synthesized DNA. The landmark achievement was the creation of **Mycoplasma mycoides JCVI-syn1.0** in 2010 by Craig Venter's team — the first self-replicating cell controlled by a completely synthetic genome (1.08 Mbp). This was followed by **JCVI-syn3.0** in 2016, a minimal cell with only 473 genes, representing the smallest genome capable of sustaining independent life.

### Prokaryotic Genome Architecture

Bacterial genomes are organized with remarkable efficiency and regularity:

- **Operons**: Functionally related genes are transcribed as a single polycistronic mRNA (e.g., the *lac* operon contains *lacZ*, *lacY*, *lacA*)
- **Promoters**: Recognized by sigma factors; the σ⁷⁰ housekeeping promoter has consensus −10 (TATAAT) and −35 (TTGACA) elements
- **Shine-Dalgarno sequences**: Ribosome binding sites (consensus AGGAGG) located 5–8 bp upstream of the AUG start codon, complementary to the 3′ end of 16S rRNA
- **Rho-independent terminators**: Palindromic GC-rich sequences forming stem-loop hairpins followed by a poly-U tract, signaling transcription termination
- **GC content**: Varies characteristically by species (e.g., *E. coli* ~50.8%, *Streptomyces* ~72%, *Mycoplasma* ~25%)

### ATP Synthase: The Universal Energy Machine

The prompt sequence for this tutorial is derived from an **ATP synthase subunit** gene. ATP synthase (F₀F₁-ATPase) is one of the most conserved protein complexes in all of biology, present in bacteria, mitochondria, and chloroplasts. It uses the proton motive force generated by the electron transport chain to drive the synthesis of ATP from ADP and inorganic phosphate through a remarkable **rotary catalytic mechanism**.

The bacterial ATP synthase operon (*atp* operon in *E. coli*) contains 8 genes encoding both the membrane-embedded F₀ sector (proton channel) and the cytoplasmic F₁ sector (catalytic head). This operon structure makes it an ideal starting point for genome-scale generation, as EVO2 can learn to extend the operon context into neighboring genomic regions.

### How EVO2 Generates Genome-Scale Sequences

At temperature 0.85 and generating 6,000 bp, EVO2 produces sequences that recapitulate bacterial genome organization:

1. **Multiple ORFs**: The generated sequence typically contains 4–7 predicted open reading frames, reflecting the gene-dense nature of prokaryotic genomes (~87% coding in *E. coli*)
2. **Regulatory elements**: Shine-Dalgarno sequences appear upstream of predicted start codons
3. **Consistent GC content**: Generated sequences maintain GC content close to ~50%, matching enteric bacteria
4. **Operon-like organization**: Genes with related functions may cluster together, as the model has learned co-expression patterns

### Quality Assessment with Perplexity

**Perplexity** is a standard metric for evaluating language model outputs, measuring how surprised the model is by a sequence. For genomic sequences:

- **Low perplexity** = the sequence looks "natural" to the model (consistent with training data patterns)
- **High perplexity** = the sequence contains unusual features (novel gene arrangements, atypical codon usage)

Students assess generated genomes by computing per-position perplexity scores and identifying regions where the model is most/least confident. This provides insight into which genomic features (coding vs. noncoding, conserved vs. variable) are best captured by the model.

### Applications in Synthetic Biology

Computational genome design is a prerequisite for the emerging field of **whole-genome engineering**:

- **Minimal genomes**: Designing organisms with only essential genes for predictable behavior
- **Recoded genomes**: Replacing natural codons with synonymous alternatives to free codon space for non-standard amino acids (e.g., the Sc2.0 synthetic yeast project)
- **Xenobiology**: Creating organisms with non-natural genetic systems resistant to environmental gene transfer""",
        "detailed_description_ko": """## 합성 유전체학: 생명을 처음부터 구축하기

**합성 유전체학**은 화학적으로 합성된 DNA로부터 전체 유전체를 설계하고 구축하는 분야이다. 획기적인 성과는 2010년 Craig Venter 팀에 의한 **Mycoplasma mycoides JCVI-syn1.0**의 생성으로, 이는 완전히 합성된 유전체(1.08 Mbp)에 의해 제어되는 최초의 자기 복제 세포였다. 이후 2016년에 473개 유전자만을 가진 최소 세포인 **JCVI-syn3.0**이 뒤를 이었으며, 이는 독립적 생명을 유지할 수 있는 가장 작은 유전체를 나타낸다.

### 원핵생물 유전체 구조

세균 유전체는 놀라운 효율성과 규칙성으로 조직되어 있다:

- **오페론**: 기능적으로 관련된 유전자들이 단일 다시스트론 mRNA로 전사됨(예: *lac* 오페론은 *lacZ*, *lacY*, *lacA*를 포함)
- **프로모터**: 시그마 인자에 의해 인식됨; σ⁷⁰ 하우스키핑 프로모터는 공통 −10(TATAAT) 및 −35(TTGACA) 요소를 가짐
- **Shine-Dalgarno 서열**: AUG 시작 코돈 상류 5~8 bp에 위치하는 리보솜 결합 부위(공통 서열 AGGAGG)로, 16S rRNA의 3′ 말단에 상보적
- **Rho 비의존성 종결자**: 폴리-U 트랙이 뒤따르는 줄기-루프 헤어핀을 형성하는 회문구조 GC 풍부 서열로, 전사 종결을 신호
- **GC 함량**: 종에 따라 특징적으로 다양함(예: *E. coli* ~50.8%, *Streptomyces* ~72%, *Mycoplasma* ~25%)

### ATP 합성효소: 보편적 에너지 기계

본 튜토리얼의 프롬프트 서열은 **ATP 합성효소 소단위** 유전자에서 유래한다. ATP 합성효소(F₀F₁-ATPase)는 생물학 전체에서 가장 보존된 단백질 복합체 중 하나로, 세균, 미토콘드리아, 엽록체에 존재한다. 전자 전달 사슬에 의해 생성된 양성자 구동력을 이용하여 놀라운 **회전 촉매 메커니즘**을 통해 ADP와 무기 인산으로부터 ATP 합성을 구동한다.

세균 ATP 합성효소 오페론(*E. coli*의 *atp* 오페론)은 막에 매입된 F₀ 섹터(양성자 채널)와 세포질 F₁ 섹터(촉매 머리) 모두를 암호화하는 8개 유전자를 포함한다. 이 오페론 구조는 EVO2가 오페론 문맥을 인접 유전체 영역으로 확장하는 것을 학습할 수 있으므로, 유전체 규모 생성의 이상적인 출발점이 된다.

### EVO2의 유전체 규모 서열 생성 방법

온도 0.85에서 6,000 bp를 생성하면, EVO2는 세균 유전체 조직을 재현하는 서열을 생성한다:

1. **다수의 ORF**: 생성된 서열은 일반적으로 4~7개의 예측 개방 읽기 틀을 포함하며, 이는 원핵생물 유전체의 유전자 밀집 특성(~87% 코딩, *E. coli* 기준)을 반영
2. **조절 요소**: 예측된 시작 코돈 상류에 Shine-Dalgarno 서열이 출현
3. **일관된 GC 함량**: 생성된 서열은 장내 세균과 일치하는 ~50%에 가까운 GC 함량 유지
4. **오페론 유사 조직**: 모델이 공동 발현 패턴을 학습했으므로, 관련 기능을 가진 유전자가 함께 클러스터될 수 있음

### 혼란도를 이용한 품질 평가

**혼란도(perplexity)**는 언어 모델 출력을 평가하는 표준 지표로, 모델이 서열에 대해 얼마나 놀라는지를 측정한다. 유전체 서열의 경우:

- **낮은 혼란도** = 서열이 모델에게 "자연스럽게" 보임(훈련 데이터 패턴과 일치)
- **높은 혼란도** = 서열이 비정상적 특징을 포함(새로운 유전자 배열, 비전형적 코돈 사용)

학생들은 위치별 혼란도 점수를 계산하고 모델이 가장/가장 덜 확신하는 영역을 식별하여 생성된 유전체를 평가한다. 이는 어떤 유전체 특징(코딩 대 비코딩, 보존 대 가변)이 모델에 의해 가장 잘 포착되는지에 대한 통찰을 제공한다.

### 합성생물학에서의 응용

전산 유전체 설계는 부상하는 **전체 유전체 공학** 분야의 전제 조건이다:

- **최소 유전체**: 예측 가능한 행동을 위해 필수 유전자만을 가진 생물체 설계
- **재코딩된 유전체**: 비표준 아미노산을 위한 코돈 공간 확보를 위해 자연 코돈을 동의 대안으로 교체(예: Sc2.0 합성 효모 프로젝트)
- **제노바이올로지(Xenobiology)**: 환경 유전자 전달에 내성을 가진 비자연 유전 시스템을 가진 생물체 생성""",
        "category": "sequence_generation",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "ATGAACGAAAATCTGTTCGCTTCATTCATTGCCCCCACAATCCTAG",
        "prompt_params": json.dumps({
            "length": 6000,
            "temperature": 0.85,
            "top_k": 50,
            "context": "genome_scale_design"
        }),
        "expected_output": "EVO2 generates 6kb sequences with multiple ORFs, realistic GC content (~50% for E. coli), and Shine-Dalgarno sequences upstream of start codons. Assess coherence using perplexity metrics and BLAST against NCBI bacterial genomes.",
        "difficulty": "advanced",
        "learning_objectives": "Genome architecture; Operon structure; Synthetic biology; Perplexity-based quality control",
        "display_order": 8
    },
    {
        "title": "Tutorial 9: Decode Latent Sequence Features",
        "description": "Use EVO2's transformer attention layers to identify cryptic splice sites and prophage integration sites. Feed a human genome segment with known alternative splicing and visualize layer activations to interpret model decision-making.",
        "detailed_description": """## RNA Splicing: A Fundamental Process in Gene Expression

**RNA splicing** is the process by which introns (non-coding intervening sequences) are removed from pre-mRNA and exons (expressed sequences) are joined together to form mature mRNA. In humans, approximately **95% of multi-exon genes** undergo alternative splicing, generating multiple mRNA isoforms from a single gene and vastly expanding the proteome diversity beyond the ~20,000 protein-coding genes in the genome.

### Splice Site Signals

The spliceosome — a megadalton ribonucleoprotein complex composed of five small nuclear RNAs (snRNAs) and >100 proteins — recognizes conserved sequence motifs at intron-exon boundaries:

- **5′ splice site (donor)**: Consensus **GT**AAGU at the intron start; the GU dinucleotide is nearly invariant
- **3′ splice site (acceptor)**: Consensus YYY**AG** at the intron end, preceded by a polypyrimidine tract
- **Branch point**: An adenosine residue (consensus YNYURAY) located 18–40 nt upstream of the 3′ splice site, forming the lariat intermediate
- **Exonic/Intronic Splicing Enhancers (ESE/ISE)**: Short motifs bound by SR proteins that promote exon inclusion

The prompt sequence **GTGAGTTTGTCTGGTAAGT** contains a canonical **GT...AG** splice donor pattern, which serves as a seed for EVO2 to generate sequences with splicing-relevant features.

### Alternative Splicing and Disease

Alternative splicing is regulated in a tissue-specific and developmental stage-specific manner. Dysregulation of splicing causes or contributes to numerous human diseases:

- **Spinal Muscular Atrophy (SMA)**: A C>T transition in *SMN2* exon 7 weakens an ESE, causing exon skipping and producing a truncated, unstable protein
- **Frontotemporal Dementia**: Mutations at the *MAPT* (tau) exon 10 splice site alter the ratio of 3R to 4R tau isoforms
- **Cancer**: Widespread splicing dysregulation produces pro-tumorigenic isoforms (e.g., anti-apoptotic Bcl-xL vs. pro-apoptotic Bcl-xS)

An estimated **15–50% of disease-causing mutations** affect splicing, either by disrupting canonical splice sites or by altering regulatory elements (ESEs, ESSs) recognized by RNA-binding proteins.

### Cryptic Splice Sites

**Cryptic splice sites** are sequences that resemble canonical splice sites but are normally not used by the spliceosome. They become activated when:

1. A nearby canonical splice site is destroyed by mutation
2. *Trans*-acting splicing factors are altered (e.g., in cancer)
3. Chromatin structure or transcription speed changes, affecting co-transcriptional splicing

Cryptic splice site activation can insert intronic sequences into mRNA (intron retention), skip exons, or create novel exon-intron boundaries, often with pathogenic consequences.

### Transformer Attention and Biological Interpretability

EVO2 is built on the **StripedHyena** architecture, which combines attention layers with state-space model layers. The attention mechanism computes pairwise relationships between all positions in the input sequence, creating **attention maps** that reveal which nucleotides the model considers most important for predicting each position.

When processing sequences with splice sites, attention patterns typically show:

- **High attention at GT-AG dinucleotides**: The model focuses on invariant splice site nucleotides
- **Branch point recognition**: Upstream attention peaks at the branch point adenosine
- **Long-range exon-exon interactions**: Attention connects paired splice sites across introns
- **ESE/ESS detection**: Patterns of attention within exons correspond to known splicing regulatory elements

### What Students Will Learn

This tutorial teaches students to:

1. Identify canonical and cryptic splice motifs in EVO2-generated sequences
2. Understand how transformer models learn biological grammar
3. Interpret attention visualizations as evidence of mechanistic understanding
4. Connect computational predictions to the molecular biology of pre-mRNA processing""",
        "detailed_description_ko": """## RNA 스플라이싱: 유전자 발현의 근본적 과정

**RNA 스플라이싱**은 인트론(비코딩 개재 서열)이 전구체 mRNA에서 제거되고 엑손(발현 서열)이 결합되어 성숙 mRNA를 형성하는 과정이다. 인간에서 **다중 엑손 유전자의 약 95%**가 선택적 스플라이싱을 거치며, 단일 유전자로부터 복수의 mRNA 이소폼을 생성하여 유전체 내 ~20,000개 단백질 코딩 유전자를 넘어서는 단백질체(proteome) 다양성을 크게 확장한다.

### 스플라이스 부위 신호

스플라이소좀 — 5개의 소핵 RNA(snRNA)와 100개 이상의 단백질로 구성된 메가달톤 규모의 리보핵산단백질 복합체 — 은 인트론-엑손 경계에서 보존된 서열 모티프를 인식한다:

- **5′ 스플라이스 부위(공여체)**: 인트론 시작부의 공통 서열 **GT**AAGU; GU 이뉴클레오타이드는 거의 불변
- **3′ 스플라이스 부위(수용체)**: 인트론 끝의 공통 서열 YYY**AG**, 폴리피리미딘 트랙이 선행
- **분기점**: 3′ 스플라이스 부위 상류 18~40 nt에 위치하는 아데노신 잔기(공통 서열 YNYURAY)로, 올가미(lariat) 중간체 형성
- **엑손/인트론 스플라이싱 인핸서(ESE/ISE)**: SR 단백질이 결합하여 엑손 포함을 촉진하는 짧은 모티프

프롬프트 서열 **GTGAGTTTGTCTGGTAAGT**는 정규 **GT...AG** 스플라이스 공여체 패턴을 포함하며, EVO2가 스플라이싱 관련 특징을 가진 서열을 생성하기 위한 시드 역할을 한다.

### 선택적 스플라이싱과 질병

선택적 스플라이싱은 조직 특이적 및 발달 단계 특이적 방식으로 조절된다. 스플라이싱의 조절 이상은 수많은 인간 질병을 유발하거나 기여한다:

- **척수성 근위축증(SMA)**: *SMN2* 엑손 7의 C>T 전이가 ESE를 약화시켜 엑손 건너뛰기를 유발하고 절단된 불안정 단백질 생성
- **전두측두 치매**: *MAPT*(타우) 엑손 10 스플라이스 부위의 돌연변이가 3R 대 4R 타우 이소폼의 비율 변경
- **암**: 광범위한 스플라이싱 조절 이상이 종양 촉진 이소폼 생성(예: 항세포자멸사 Bcl-xL 대 촉진세포자멸사 Bcl-xS)

**질병 유발 돌연변이의 약 15~50%**가 정규 스플라이스 부위를 파괴하거나 RNA 결합 단백질이 인식하는 조절 요소(ESE, ESS)를 변경하여 스플라이싱에 영향을 미치는 것으로 추정된다.

### 잠재 스플라이스 부위

**잠재 스플라이스 부위(cryptic splice sites)**는 정규 스플라이스 부위와 유사하지만 일반적으로 스플라이소좀에 의해 사용되지 않는 서열이다. 다음의 경우 활성화된다:

1. 인접한 정규 스플라이스 부위가 돌연변이에 의해 파괴된 경우
2. *트랜스* 작용 스플라이싱 인자가 변경된 경우(예: 암에서)
3. 크로마틴 구조나 전사 속도가 변화하여 공전사 스플라이싱에 영향을 미치는 경우

잠재 스플라이스 부위의 활성화는 mRNA에 인트론 서열을 삽입하거나(인트론 보유), 엑손을 건너뛰거나, 새로운 엑손-인트론 경계를 생성할 수 있으며, 종종 병원성 결과를 초래한다.

### 트랜스포머 어텐션과 생물학적 해석 가능성

EVO2는 어텐션 레이어와 상태 공간 모델 레이어를 결합한 **StripedHyena** 아키텍처를 기반으로 구축되었다. 어텐션 메커니즘은 입력 서열의 모든 위치 간 쌍별 관계를 계산하여, 모델이 각 위치를 예측하는 데 가장 중요하다고 간주하는 뉴클레오타이드를 드러내는 **어텐션 맵**을 생성한다.

스플라이스 부위가 있는 서열을 처리할 때, 어텐션 패턴은 일반적으로 다음을 보여준다:

- **GT-AG 이뉴클레오타이드에서의 높은 어텐션**: 모델이 불변 스플라이스 부위 뉴클레오타이드에 집중
- **분기점 인식**: 분기점 아데노신에서의 상류 어텐션 피크
- **장거리 엑손-엑손 상호작용**: 어텐션이 인트론을 가로질러 쌍을 이루는 스플라이스 부위를 연결
- **ESE/ESS 감지**: 엑손 내 어텐션 패턴이 알려진 스플라이싱 조절 요소와 대응

### 학생들이 배울 내용

본 튜토리얼은 학생들에게 다음을 가르친다:

1. EVO2 생성 서열에서 정규 및 잠재 스플라이스 모티프 식별
2. 트랜스포머 모델이 생물학적 문법을 학습하는 방식의 이해
3. 어텐션 시각화를 메커니즘적 이해의 증거로 해석
4. 전산 예측을 전구체 mRNA 처리의 분자생물학과 연결""",
        "category": "annotation",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "GTGAGTTTGTCTGGTAAGT",
        "prompt_params": json.dumps({
            "length": 300,
            "temperature": 0.65,
            "top_k": 35,
            "context": "feature_interpretation",
            "extract_attention": True
        }),
        "expected_output": "EVO2 generates sequences containing canonical (GT-AG) and cryptic splice motifs. Students identify: (1) Exon-intron boundaries, (2) Branch point sequences, (3) Polypyrimidine tracts. High attention weights at splice sites indicate mechanistic understanding.",
        "difficulty": "advanced",
        "learning_objectives": "Splice site recognition; Transformer interpretability; Latent feature analysis; Alternative splicing",
        "display_order": 9
    },
    {
        "title": "Tutorial 10: Cross-Domain Evolutionary Simulation",
        "description": "Prompt EVO2 with a human gene sequence tagged with archaeal ribosomal RNA markers to generate hybrid sequences. Simulate horizontal gene transfer or panspermia scenarios by scoring functionality across phylogenetic domains.",
        "detailed_description": """## Horizontal Gene Transfer and the Tree of Life

**Horizontal gene transfer (HGT)**, also called lateral gene transfer, is the transmission of genetic material between organisms through mechanisms other than vertical inheritance (parent to offspring). HGT is now recognized as a major force in prokaryotic evolution, with an estimated **81% of genes** in a typical bacterial genome having been laterally acquired at some point in their evolutionary history.

### Mechanisms of Horizontal Gene Transfer

Three primary mechanisms mediate HGT in bacteria:

1. **Transformation**: Uptake of free DNA from the environment. Naturally competent species like *Bacillus subtilis* and *Haemophilus influenzae* actively import environmental DNA.
2. **Transduction**: Bacteriophage-mediated transfer. Generalized transduction packages random host DNA fragments; specialized transduction transfers genes adjacent to prophage integration sites.
3. **Conjugation**: Direct cell-to-cell transfer via pili or cell fusion. The F-plasmid of *E. coli* is the archetypal conjugative element.

In addition, **gene transfer agents (GTAs)**, **membrane vesicles**, and **nanotubes** have been identified as alternative HGT mechanisms.

### The Three Domains of Life

Carl Woese's 1977 discovery that ribosomal RNA sequences define three distinct domains of life — **Bacteria**, **Archaea**, and **Eukarya** — revolutionized our understanding of evolutionary relationships. The **16S/18S ribosomal RNA** gene has become the gold standard for phylogenetic classification because:

- It is present in all cellular life forms
- It contains both highly conserved regions (for universal primer design) and variable regions (for taxonomic classification)
- It has a slow mutation rate due to strong functional constraints
- A vast reference database exists (>10 million sequences in SILVA)

The prompt sequence for this tutorial (**TACGGAGGGTGCAAGCGTTAATCGGAATTACTGGGCGTAAAGCGCACGTAGGTGG**) is derived from the **V3-V4 hypervariable region** of the bacterial 16S rRNA gene, one of the most commonly sequenced regions in microbiome studies.

### Cross-Domain Chimeras in Nature

While cross-domain HGT is rarer than within-domain transfer, notable examples exist:

- **Mitochondria and chloroplasts**: The endosymbiotic origin of these organelles represents the most dramatic cross-domain gene transfer in evolutionary history. Mitochondrial genes have been progressively transferred to the nuclear genome over ~1.5 billion years.
- **Agrobacterium T-DNA**: The soil bacterium *Agrobacterium tumefaciens* naturally transfers DNA into plant cell nuclei, a mechanism now widely used in plant genetic engineering.
- **Bdelloid rotifers**: These microscopic animals have acquired ~8% of their genes from bacteria, fungi, and plants through HGT — an exceptionally high rate for eukaryotes.
- **Human genome**: Approximately **145 genes** in the human genome appear to have been acquired from bacteria through ancient HGT events, though this number is debated.

### How EVO2 Handles Cross-Domain Sequences

Because EVO2 was trained on genomic sequences from **all domains of life** (bacteria, archaea, eukaryotes, viruses, and organellar genomes), it has learned domain-specific sequence features:

- **Prokaryotic markers**: Shine-Dalgarno sequences, -10/-35 promoter boxes, rho-independent terminators
- **Eukaryotic markers**: GT-AG splice sites, Kozak consensus, AATAAA polyadenylation signals
- **Archaeal markers**: TATA-like promoter boxes recognized by archaeal TBP, BRE elements

When prompted with a chimeric sequence combining 16S rRNA (prokaryotic) with human coding sequences (eukaryotic), EVO2 generates sequences that blend features from both domains. The temperature parameter (0.9, relatively high) encourages creative chimeric outputs rather than simply extending one domain's patterns.

### Evolutionary Thought Experiments

This tutorial enables students to explore profound questions:

1. **Domain boundaries**: How distinct are the genomic signatures of Bacteria, Archaea, and Eukarya? Can a model interpolate between them?
2. **Functional compatibility**: Could a prokaryotic ribosome binding site (Shine-Dalgarno) function in a eukaryotic context? (Generally no, because eukaryotic ribosomes use a scanning mechanism.)
3. **Panspermia hypothesis**: If life originated elsewhere and was transferred to Earth via meteorites, what genomic features would we expect to find conserved across planetary genomes?
4. **Synthetic biology**: Could functional cross-domain chimeric organisms be engineered? Projects like the **Synthetic Yeast Genome (Sc2.0)** are exploring the boundaries of genome redesign.

### Scoring and Analysis

Students score segments of the generated chimeric sequences to identify:

- Regions with high prokaryotic character (low score when evaluated against eukaryotic context)
- Regions with high eukaryotic character (low score when evaluated against prokaryotic context)
- Transition zones where the model interpolates between domain-specific features

This analysis teaches the concept of **sequence context** and how genomic features are defined relative to their evolutionary background.""",
        "detailed_description_ko": """## 수평적 유전자 전달과 생명의 나무

**수평적 유전자 전달(HGT, Horizontal Gene Transfer)**은 측면 유전자 전달이라고도 하며, 수직적 유전(부모에서 자손으로)이 아닌 메커니즘을 통해 생물체 간에 유전 물질이 전달되는 것을 말한다. HGT는 현재 원핵생물 진화의 주요 동력으로 인정되며, 전형적인 세균 유전체에서 **유전자의 약 81%**가 진화 역사의 어느 시점에서 측면으로 획득된 것으로 추정된다.

### 수평적 유전자 전달의 메커니즘

세균에서 HGT를 매개하는 세 가지 주요 메커니즘이 있다:

1. **형질전환(Transformation)**: 환경으로부터 유리 DNA의 흡수. *Bacillus subtilis*와 *Haemophilus influenzae*와 같은 자연 적격 종은 환경 DNA를 능동적으로 도입한다.
2. **형질도입(Transduction)**: 박테리오파지 매개 전달. 일반화된 형질도입은 무작위 숙주 DNA 단편을 패키징하며, 특수화된 형질도입은 프로파지 통합 부위에 인접한 유전자를 전달한다.
3. **접합(Conjugation)**: 필리 또는 세포 융합을 통한 직접적 세포-세포 전달. *E. coli*의 F-플라스미드가 대표적인 접합 요소이다.

또한 **유전자 전달 인자(GTA)**, **막 소포**, **나노튜브**가 대안적 HGT 메커니즘으로 확인되었다.

### 생명의 세 도메인

Carl Woese의 1977년 발견 — 리보솜 RNA 서열이 생명의 세 가지 구별된 도메인인 **세균(Bacteria)**, **고세균(Archaea)**, **진핵생물(Eukarya)**을 정의한다는 것 — 은 진화적 관계에 대한 이해를 혁명적으로 변화시켰다. **16S/18S 리보솜 RNA** 유전자는 계통분류학적 분류의 표준이 되었는데, 이는 다음과 같은 이유 때문이다:

- 모든 세포 생명체에 존재
- 고도로 보존된 영역(보편적 프라이머 설계용)과 가변 영역(분류학적 분류용) 모두 포함
- 강한 기능적 제약으로 인한 느린 돌연변이 속도
- 방대한 참조 데이터베이스 존재(SILVA에 1,000만 개 이상의 서열)

본 튜토리얼의 프롬프트 서열(**TACGGAGGGTGCAAGCGTTAATCGGAATTACTGGGCGTAAAGCGCACGTAGGTGG**)은 마이크로바이옴 연구에서 가장 흔하게 서열 분석되는 영역 중 하나인 세균 16S rRNA 유전자의 **V3-V4 초가변 영역**에서 유래한다.

### 자연에서의 교차 도메인 키메라

교차 도메인 HGT는 도메인 내 전달보다 드물지만, 주목할 만한 사례가 존재한다:

- **미토콘드리아와 엽록체**: 이들 세포소기관의 내공생 기원은 진화 역사상 가장 극적인 교차 도메인 유전자 전달을 대표한다. 미토콘드리아 유전자는 약 15억 년에 걸쳐 점진적으로 핵 유전체로 전달되었다.
- **Agrobacterium T-DNA**: 토양 세균 *Agrobacterium tumefaciens*는 자연적으로 DNA를 식물 세포 핵으로 전달하며, 이 메커니즘은 현재 식물 유전공학에 널리 사용된다.
- **윤충류(Bdelloid rotifers)**: 이 미세 동물은 HGT를 통해 세균, 균류, 식물로부터 유전자의 ~8%를 획득했으며 — 이는 진핵생물로서는 예외적으로 높은 비율이다.
- **인간 유전체**: 인간 유전체의 약 **145개 유전자**가 고대 HGT 사건을 통해 세균으로부터 획득된 것으로 보이나, 이 수치는 논쟁 중이다.

### EVO2의 교차 도메인 서열 처리 방법

EVO2는 **생명의 모든 도메인**(세균, 고세균, 진핵생물, 바이러스, 세포소기관 유전체)의 유전체 서열로 훈련되었으므로, 도메인 특이적 서열 특징을 학습하였다:

- **원핵생물 마커**: Shine-Dalgarno 서열, -10/-35 프로모터 상자, rho 비의존성 종결자
- **진핵생물 마커**: GT-AG 스플라이스 부위, Kozak 공통 서열, AATAAA 폴리아데닐화 신호
- **고세균 마커**: 고세균 TBP가 인식하는 TATA 유사 프로모터 상자, BRE 요소

16S rRNA(원핵생물)와 인간 코딩 서열(진핵생물)을 결합한 키메라 서열로 프롬프팅하면, EVO2는 두 도메인의 특징을 혼합한 서열을 생성한다. 온도 매개변수(0.9, 상대적으로 높음)는 단순히 한 도메인의 패턴을 확장하는 것이 아니라 창의적인 키메라 출력을 장려한다.

### 진화적 사고 실험

본 튜토리얼은 학생들이 심오한 질문을 탐구할 수 있게 한다:

1. **도메인 경계**: 세균, 고세균, 진핵생물의 유전체 서명은 얼마나 뚜렷한가? 모델이 그 사이를 보간할 수 있는가?
2. **기능적 호환성**: 원핵생물의 리보솜 결합 부위(Shine-Dalgarno)가 진핵생물 맥락에서 기능할 수 있는가? (일반적으로 불가능한데, 진핵생물 리보솜은 스캐닝 메커니즘을 사용하기 때문)
3. **범종설(Panspermia) 가설**: 생명이 다른 곳에서 기원하여 운석을 통해 지구로 전달되었다면, 행성 유전체 전반에서 어떤 유전체 특징이 보존될 것으로 예상되는가?
4. **합성생물학**: 기능적인 교차 도메인 키메라 생물체를 설계할 수 있는가? **합성 효모 유전체(Sc2.0)** 프로젝트와 같은 것이 유전체 재설계의 한계를 탐구하고 있다.

### 점수 산정 및 분석

학생들은 생성된 키메라 서열의 구간에 점수를 매겨 다음을 식별한다:

- 높은 원핵생물 특성을 가진 영역(진핵생물 문맥에서 평가할 때 낮은 점수)
- 높은 진핵생물 특성을 가진 영역(원핵생물 문맥에서 평가할 때 낮은 점수)
- 모델이 도메인 특이적 특징 사이를 보간하는 전이 구역

이 분석은 **서열 문맥**의 개념과 유전체 특징이 진화적 배경에 상대적으로 어떻게 정의되는지를 가르친다.""",
        "category": "design",
        "prompt_type": "generate_sequence",
        "prompt_sequence": "TACGGAGGGTGCAAGCGTTAATCGGAATTACTGGGCGTAAAGCGCACGTAGGTGG",
        "prompt_params": json.dumps({
            "length": 800,
            "temperature": 0.9,
            "top_k": 60,
            "context": "cross_domain_evolution"
        }),
        "expected_output": "EVO2 generates chimeric sequences blending eukaryotic and prokaryotic features. Students score segments for prokaryotic functionality (ribosome binding) vs eukaryotic (spliceosome recognition). Debate horizontal gene transfer vs convergent evolution.",
        "difficulty": "advanced",
        "learning_objectives": "Horizontal gene transfer; Phylogenetic analysis; Domain-specific genomic features; Evolutionary mechanisms",
        "display_order": 10
    }
]


async def populate_prompts():
    """Populate the prompts table with tutorial examples."""
    db_path = "evo2_portal.db"

    async with aiosqlite.connect(db_path) as db:
        # Clear existing prompts
        await db.execute("DELETE FROM prompts")

        # Insert tutorials
        for prompt_data in TUTORIAL_PROMPTS:
            await db.execute(
                """
                INSERT INTO prompts (
                    title, description, detailed_description, detailed_description_ko,
                    category, prompt_type, prompt_sequence, prompt_params,
                    expected_output, difficulty, learning_objectives, display_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    prompt_data["title"],
                    prompt_data["description"],
                    prompt_data["detailed_description"],
                    prompt_data["detailed_description_ko"],
                    prompt_data["category"],
                    prompt_data["prompt_type"],
                    prompt_data["prompt_sequence"],
                    prompt_data["prompt_params"],
                    prompt_data["expected_output"],
                    prompt_data["difficulty"],
                    prompt_data["learning_objectives"],
                    prompt_data["display_order"]
                )
            )

        await db.commit()
        print(f"Successfully inserted {len(TUTORIAL_PROMPTS)} tutorial prompts")


if __name__ == "__main__":
    asyncio.run(populate_prompts())
