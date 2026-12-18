/**
 * IRIS research collection: papers bundled with the sample Data Library.
 *
 * Two groups:
 *  - own:       research by M. A. Saadan Qasmani with Dr. Osman Gültekin and
 *               colleagues, taken from saadanqasmani.com (the published JUMP
 *               paper and the public abstracts of working papers).
 *  - reference: well-cited papers on education economics, the law and
 *               regulation of recruitment agents and visas, and recruitment
 *               strategy.
 *
 * Copyright: no full text is republished. Every entry is a citation, its
 * abstract (or an IRIS summary, clearly labelled) and a link to the source.
 * Each entry is seeded into the Data Library as an ordinary document, so Ask
 * IRIS retrieves it exactly like a file a university uploads.
 */

export type ResearchAccess = 'full-text' | 'citation';

export interface ResearchPaper {
  id: string;
  group: 'own' | 'reference';
  topic: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  link: string | null;
  linkLabel: string;
  access: ResearchAccess;
  abstract: string | null;
  summary?: string;
  keyFindings?: string[];
  findingsSource?: string;
  keywords?: string[];
  use?: string;
  citations?: number;
}

export const RESEARCH_PAPERS: ResearchPaper[] = [
  {
    "id": "own-structural-marginalization-turkish-universities",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "Marginalization and Inclusion of International Students in Turkish Universities: Tokenism, Hope Trafficking, and the Erosion of Soft Power",
    "authors": [
      "Osman Gültekin",
      "Muhammad Ahmed Saadan Qasmani"
    ],
    "year": 2026,
    "venue": "Published December 2026, Journal of Underrepresented & Minority Progress 10(2)",
    "link": "https://doi.org/10.32674/btksdp14",
    "linkLabel": "DOI 10.32674/btksdp14",
    "access": "citation",
    "abstract": "This study examines the experiences of international students in Turkish universities, focusing on marginalization, discrimination, and the gap between institutional promises and lived realities. Using survey data from 580 international students from 70 nationalities, the research evaluates seven dimensions, including tokenism and expectation vs. reality alignment (hope trafficking). Results reveal weak institutional support, stereotyping, emotional exhaustion, and isolation. Marginalization and hope trafficking correlate significantly with psychological stress; intercultural competence relates most strongly to marginalization. Drawing on Deardorff's (2006) Pyramid Model, Gültekin's (2020a) soft power framework, and Pham and Tran's (2015) intercultural capital model, the paper argues that marginalization is a systemic, not individual, failure and introduces tokenism and hope trafficking as mid-level theoretical tools linking institutional practice to macro-political consequence.",
    "keywords": [
      "marginalization",
      "tokenism",
      "hope trafficking",
      "intercultural competence",
      "international higher education",
      "international relations"
    ],
    "keyFindings": [
      "Survey of 580 international students from 70 nationalities in Turkish universities, across seven dimensions including tokenism and hope trafficking.",
      "Institutional intercultural competence deficit against reported marginalization: r = 0.80, the strongest association in the dataset.",
      "Breached recruitment promises against psychological harm: r = 0.66.",
      "Mean institutional intercultural competence: 2.62 on a five-point scale.",
      "Only 28.4% affirm that university leadership promotes meaningful inclusion.",
      "Only 18.4% agreed that agencies gave them realistic expectations; 51.1% agreed they had been misled before enrolment.",
      "Hope trafficking: the systematic promotion of international education to prospective students, particularly those from contexts of limited socioeconomic opportunity, through narratives of opportunity that the institution knows, or should know, will not be delivered."
    ],
    "use": "Use for any question on international student inclusion, marginalization, agent-driven mis-selling (hope trafficking) and student wellbeing in Turkish universities.",
    "findingsSource": "Key findings as reported on saadanqasmani.com (IRIS, ICD and Recruitment pages)."
  },
  {
    "id": "own-ai-international-academic-relations",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "The Role of Artificial Intelligence in International Academic Relations and the Internationalization of Higher Education Institutions: An Empirical Analysis from an Emerging Comprehensive University",
    "authors": [
      "Osman Gültekin",
      "Muhammad Ahmed Saadan Qasmani"
    ],
    "year": 2026,
    "venue": "Working paper, in progress",
    "link": "https://saadanqasmani.com/research/ai-international-academic-relations",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "The internationalization of higher education has become a defining marker of institutional legitimacy, yet the administrative infrastructure supporting it remains remarkably underdeveloped. International offices across the Global North and Global South continue to manage complex multi-institutional relationships through email, spreadsheets, and manual approval chains, generating what this paper conceptualizes as the Internationalization Management Gap (IMG): the structural disjuncture between an institution's stated internationalization ambitions and its capacity to realize them. Drawing on qualitative data from two structured focus groups and fifteen to twenty semi-structured interviews with faculty members and international office professionals, this paper examines three questions: what barriers prevent faculty from engaging in international academic activities; what tools would meaningfully enhance that engagement; and what AI-driven institutional solutions could address these barriers systemically. The paper introduces a dual-equation framework comprising the IMG, a composite index measuring the severity of the gap across three dimensions (Information Asymmetry, Workflow Fragmentation, and Digital Infrastructure Deficit), with empirically justified equal weighting, and the Internationalization Potential Index (IPI), which measures institutional readiness to close that gap through leadership commitment and faculty readiness. There is an obvious need for automated internationalization management infrastructure within higher education institutions that is not regionally specific: it is a structural condition of twenty-first century higher education globally. The paper highlights the fact that AI-powered internationalization management systems represent the most viable structural response to IMG, and evaluates the conditions under which such systems are most likely to produce meaningful and equitable outcomes.",
    "keywords": [
      "artificial intelligence",
      "internationalization",
      "international academic relations",
      "Internationalization Management Gap",
      "Internationalization Potential Index",
      "faculty engagement",
      "MOU automation",
      "digital infrastructure",
      "workflow fragmentation",
      "Global South",
      "Global North",
      "institutional capacity",
      "composite index"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "own-six-eras-internationalization",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "Six Eras of Internationalization in Higher Education: Infrastructure, Adaptation, and the Cost of Delay",
    "authors": [
      "Osman Gültekin",
      "Muhammad Ahmed Saadan Qasmani"
    ],
    "year": 2026,
    "venue": "Submitted for review",
    "link": "https://saadanqasmani.com/research/six-eras-internationalization",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "The history of higher education internationalization is not a story of linear progress. It is a story of discontinuous leaps; moments at which the rules of international academic engagement were fundamentally rewritten, and at which institutions that recognized the shift early built structural advantages that compounded over decades, while those that delayed were rendered progressively obsolete. Universities are, by profession, the world's experts on knowledge and change. They are, by institutional habit, among the world's most consistent late adopters of it. Drawing on a structured review and qualitative content analysis of the internationalization literature, this paper proposes a periodization of higher education internationalization into six analytically distinct eras: the Diplomatic Era (1950s–1970s); the Agreement Era (1980s–2000); the Commercialization Era (1995–2005); the Rankings Era (2004–2015); the Digital Era (2012–2023); and the AI Era (2024 onwards). Building on a staged adaptation reading of Gültekin's phase-based classification (Gültekin, 2021, 2025), infrastructure theory (Star & Ruhleder, 1996; Bowker & Star, 1999), and the internationalization literature (Knight, 2004; Kehm & Teichler, 2007), the paper introduces three original theoretical contributions: i) the Invisible Threshold: the observation that each era's defining capability was only recognized as decisive after the window for first-mover advantage had closed; ii) Paper Internationalization: the structural tendency for institutions to perform each era's capability without building it; and iii) the Leapfrog Illusion: the fallacy that institutions can skip foundational infrastructure layers and arrive at the capabilities of the current era. The paper identifies four cross-era patterns: the compounding advantage thesis, the non-recovery pattern, the acceleration of each successive era, and the era-skipping problem. It concludes with a forward-looking analysis of the AI era; including the risk that AI, if confined to academic output generation rather than management infrastructure, may entrench existing hierarchies rather than disrupt them. Era 6 is the first era whose Invisible Threshold has been named in real time. The question is whether institutions will act on it before it closes.",
    "keywords": [
      "higher education internationalization",
      "periodization",
      "AI era",
      "international politics",
      "Paper Internationalization",
      "Leapfrog Illusion",
      "Invisible Threshold"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "own-selling-merit",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "Selling Merit: Scholarship Capture, Hope Trafficking, and the Architecture of Self-Congratulatory Banality in the Internationalisation of Turkish Higher Education",
    "authors": [
      "Muhammad Ahmed Saadan Qasmani",
      "Osman Gültekin"
    ],
    "year": 2026,
    "venue": "Working paper, in progress",
    "link": "https://saadanqasmani.com/research/selling-merit",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "Türkiye's emergence as a leading destination for international students (a roughly ninefold rise in a decade to more than 356,000 students, an estimated US$3 billion in annual revenue, and a state target of 500,000 by 2028) is narrated officially as a triumph of internationalisation and soft power. This paper documents a corruption architecture operating beneath that narrative, which it terms scholarship capture: the diversion of institutional scholarship allocations, mandated as instruments of merit, into a commercial channel in which they function as commission paid in kind to recruitment agencies and are then retailed to self-financing families as discounted tuition misdescribed as merit. Drawing on insider ethnography within the recruitment sector, a corpus of public agency advertising, and official enrolment statistics, the paper reconstructs the mechanism across three converging evidentiary scales. It advances a primary theoretical contribution: self-congratulatory banality, which is an extension of Arendt's account of administrative thoughtlessness in which the functionary is not fearful and obedient but proud and entrepreneurial, experiencing participation in harm as competence. It further argues that hope trafficking, the systematic mis-marketing of opportunity that generates the student volume which earns the scholarship reward, and the post-arrival abandonment of students into conditions of racialised marginalisation are not separate phenomena but the entry and exit wounds of a single incentive, within which the student is neither client nor beneficiary but a bearer instrument whose delivery triggers payment. The analysis is situated within academic capitalism, the sociology of corruption, and the political economy of credential systems, mobilising Marx, Weber, Durkheim, Bourdieu, Fanon, and Akerlof alongside contemporary scholarship. It concludes that the corruption has no orchestrating author; only a drift, structurally generated and ideologically pre-absolved, and proposes a registry-licensing-escrow architecture directed at the design rather than the personnel of the market.",
    "keywords": [
      "internationalisation of higher education",
      "corruption",
      "education agents",
      "scholarships",
      "Türkiye",
      "academic capitalism",
      "banality of evil",
      "soft power"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "own-security-sovereignty-international-student",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "Security, Sovereignty, and the International Student: Commercial Dependence and the Governance of Cross-Border Mobility",
    "authors": [
      "M. A. Saadan Qasmani",
      "R. Kutay Karaca"
    ],
    "year": 2026,
    "venue": "Working paper, in progress",
    "link": "https://saadanqasmani.com/research/security-sovereignty-international-student",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "States once recruited international students as instruments of influence; increasingly, they recruit them as sources of revenue. This paper argues that the commercialisation of international higher education has generated a structural security problem that the dominant soft-power framework is unable to perceive. As universities in many states have come to depend on international tuition for a substantial share of their income, frequently concentrated in students from a single, sometimes rival, state, this financial dependence has become a vulnerability of national sovereignty: a form of leverage, a source of systemic fragility, and an erosion of state control over a critical knowledge infrastructure. Drawing on the international dependency tradition and securitisation theory, this paper conceptualises the resulting dynamic as the securitisation of commercial dependence, and illustrates it through three cases (the United Kingdom, China, and Türkiye). It further argues that the influence rationale still invoked to justify open mobility rests on a causal mechanism, exposure producing affinity, whose conditions of efficacy have substantially eroded. The international student is thus positioned at the intersection of three state imperatives, revenue, influence, and security, that no longer cohere. The paper concludes that the governance of cross-border mobility has become the management of a contradiction that states created and cannot resolve.",
    "keywords": [
      "securitization",
      "sovereignty",
      "cross-border mobility"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "own-when-the-mou-is-the-outcome",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "When the MoU Is the Outcome: Measuring Partnership Activation in Canadian and Turkish Higher Education",
    "authors": [
      "Alyson E. King",
      "Osman Gültekin",
      "M. A. Saadan Qasmani"
    ],
    "year": 2026,
    "venue": "Working paper, in progress",
    "link": "https://saadanqasmani.com/research/when-the-mou-is-the-outcome",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "Internationalization strategies in both mature and emerging higher education systems increasingly report partnership counts as evidence of global engagement. This article asks what those counts measure. Drawing on neo-institutional accounts of ceremonial conformity and decoupling, and on critiques of partnership asymmetry developed within community-engaged research, we treat the memorandum of understanding as a ceremonial instrument whose signing is frequently the terminal act rather than the initiating one. We construct a comparative dataset of announced institutional partnerships at Canadian and Turkish universities and test each against observable activation within a five-year window, measured through indexed co-authorship, recorded student and staff mobility, jointly delivered programmes, doctoral co-supervision and jointly held external funding. We introduce the partnership activation rate as a diagnostic, together with a measure of agreement half-life, and report substantial non-activation in both systems reached by different routes: legitimacy maintenance under enrolment constraint in the Canadian case, capacity substitution under a national growth target in the Turkish case. The pattern recalls the interwar proliferation of bilateral instruments whose density was mistaken for the condition they were intended to produce. We argue that partnership announcement operates as institutional performance, that it is sustained by ranking, accreditation and reporting regimes which count agreements rather than audit them, and that the reform implication is not fewer partnerships but mandatory disclosure of activation. We close by proposing a reporting standard for institutional partnership portfolios.",
    "keywords": [
      "MoUs",
      "partnership activation",
      "Canada",
      "Türkiye"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "own-borrowed-instruments-unbuilt-systems",
    "group": "own",
    "topic": "Research by M. A. Saadan Qasmani",
    "title": "Borrowed Instruments, Unbuilt Systems: Bologna Compliance and the Formalism Inheritance in Ukraine and Türkiye",
    "authors": [
      "Benjamin Kutsyuruba",
      "Osman Gültekin",
      "M. A. Saadan Qasmani"
    ],
    "year": 2026,
    "venue": "Working paper, in progress",
    "link": "https://saadanqasmani.com/research/borrowed-instruments-unbuilt-systems",
    "linkLabel": "Abstract on saadanqasmani.com",
    "access": "citation",
    "abstract": "Ukraine and Turkiye are both peripheral adopters of the Bologna Process, and both display near-complete formal compliance: three-cycle structures, credit transfer, diploma supplements, qualifications frameworks and national quality assurance agencies. Both also display persistent gaps between instrument and function, including credit recognition that does not travel, learning outcomes generated retrospectively, and quality assurance that audits documentation rather than provision. This article asks why two systems with dissimilar institutional histories converge on the same pattern of hollow adoption. Drawing on policy borrowing scholarship and on the literature on trust and moral agency in educational institutions, we argue that each system carries a distinct inheritance of administrative formalism: in the Turkish case, a Tanzimat-era pattern in which the importation of European institutional form is treated as the acquisition of the institution itself; in the Ukrainian case, a post-Soviet reporting culture in which the produced record substitutes for the activity reported. Using national implementation reports, quality assurance agency documentation, legislative texts and mobility and recognition data, supplemented by expert interviews in both countries, we trace how each inheritance shapes which Bologna instruments are activated and which remain ceremonial. We introduce instrument activation as a diagnostic and formalism inheritance as an explanatory construct. We argue that the principal cost of hollow compliance is not administrative inefficiency but the erosion of institutional trust, and that this erosion is self-reinforcing: once academics and students learn to read institutional documents as performances, subsequent substantive reform arrives already discredited.",
    "keywords": [
      "Bologna Process",
      "Ukraine",
      "Türkiye",
      "policy formalism"
    ],
    "use": "Unpublished working paper: cite as work in progress, never as a published finding."
  },
  {
    "id": "ref-nikula-2020-agent-standards",
    "group": "reference",
    "topic": "Law and regulation of education agents",
    "title": "Education agent standards in Australia and New Zealand: government's role in agent-based international student recruitment",
    "authors": [
      "Pii-Tuulia Nikula"
    ],
    "year": 2020,
    "venue": "Studies in Higher Education",
    "link": "https://doi.org/10.1080/03075079.2020.1811219",
    "linkLabel": "DOI 10.1080/03075079.2020.1811219",
    "access": "citation",
    "abstract": "Australia and New Zealand have enacted legislation to protect international students' rights and the long-term sustainability of their export education sectors. A pivotal, but under-researched, sub-domain of these legislative frameworks is education agent-based international student recruitment. The principal-agent relationships between governments, education providers and education agents involve complex agency problems that regulators need to consider to safeguard the interests of government and international students. This article evaluates the longitudinal development of Australian and New Zealand education agent standards and other government regulation through the analysis of legislation, policy and other documentary sources. The findings demonstrate how, over time, Australia and New Zealand governments have adopted a more active principal role, seeking to steer and control education providers' engagement with education agents, predominantly through legislation. The agent standards now contain a wide array of requirements for education providers to fulfil. However, there are a number of limitations that diminish a government's ability to mitigate providers' opportunistic behaviour and protect international students. This article concludes by discussing potential future avenues for government regulation in this policy domain.",
    "use": "Use when a university asks what the law expects of it when it works with recruitment agents, or how to protect students from agent misconduct.",
    "citations": 26
  },
  {
    "id": "ref-nikula-kivisto-2019-monitoring-agents",
    "group": "reference",
    "topic": "Law and regulation of education agents",
    "title": "Monitoring of Education Agents Engaged in International Student Recruitment: Perspectives from Agency Theory",
    "authors": [
      "Pii-Tuulia Nikula",
      "Jussi Kivistö"
    ],
    "year": 2019,
    "venue": "Journal of Studies in International Education",
    "link": "https://consensus.app/papers/details/w:79d6950a-716b-4d99-b6e6-7677999642da/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "This article examines the monitoring of third-party education agents employed in international student recruitment. Agency theory identifies comprehensive monitoring as one way to ensure that agents work in the principal's best interest. By analyzing best practice guidelines, this article investigates the monitoring mechanisms proposed for education providers to mitigate information asymmetry in their education agent relationships. The findings from the analysis suggest that following the existing guidelines would only allow client institutions to partially observe the behavior of their agents. Hence, education providers should be not only guided toward more intensive use of the existing techniques but also encouraged to adopt new techniques, such as mystery shopping, to better determine education agents' true behavior.",
    "use": "Use when designing how a university checks what its agents actually tell students (audits, mystery shopping, student feedback).",
    "citations": 36
  },
  {
    "id": "ref-huang-2020-governance-agents",
    "group": "reference",
    "topic": "Law and regulation of education agents",
    "title": "Governance of agents in the recruitment of international students: a typology of contractual management approaches in higher education",
    "authors": [
      "Iona Yuelu Huang",
      "et al."
    ],
    "year": 2020,
    "venue": "Studies in Higher Education",
    "link": "https://consensus.app/papers/details/w:eadb3039-2536-474d-a8d5-a3ed6080c862/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "There is an increasing reliance on international education agents for student recruitment in Higher Education (HE), but the governance of education agents is under-researched. This study explores contractual governance approaches adopted by HE institutions for managing international education agents in the United States, United Kingdom and Australia. Fuzzy set qualitative comparative analysis of survey data from HE managers was undertaken involving contractual specificity, coordination, within-contract monitoring, relational contractual governance, market power and number of agents used. It produces a typology of four archetypes: strategic hybrids, pragmatic operators, flexible friends and laissez faire operators. The study reveals that, while the laissez faire approach is a path to failure regardless of the number of agents used and market power, there is no 'one-size fits all' linear contractual governance solution to agency problems and the achievement of results. The findings enable HE managers to better understand their agent management choices and associated outcomes.",
    "use": "Use when drafting or reviewing agent contracts, or choosing how tightly to manage an agent network.",
    "citations": 24
  },
  {
    "id": "ref-feng-2021-brokers-china",
    "group": "reference",
    "topic": "Law and regulation of education agents",
    "title": "Brokers of international student mobility: The roles and processes of education agents in China",
    "authors": [
      "Siyuan Feng",
      "et al."
    ],
    "year": 2021,
    "venue": "European Journal of Education",
    "link": "https://consensus.app/papers/details/w:9f764002-f51d-4799-9417-46f3233db139/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "The study on which this article reports explored the role of education agents in international student mobility, developing a better understanding of how they operate, behave and think when dealing with the admissions processes of universities overseas. The behaviours and reasoning, the modus operandi, and positioning of education agents are analysed using agency theory; specifically, the information-asymmetric relations that they have with the principals they serve. The context analysed was characterised by two types of admissions practices: (a) direct admissions to the university without the need for any preparatory courses and (b) dual admissions involving enrolment in the host universities' preparatory language centres before university enrolment proper. Students and their families are principals in both types of admissions processes, whereas universities overseas serve as a principal in the dual admissions process. The findings demonstrate a mix of transparent practices and those that border to unethical practices in international university admissions services, as well as student dependence on service providing agents who operate free from accountability. Agents are identified as a cog in the machine of international higher education, which increasingly works as a mechanism of socioeconomic reproduction.",
    "use": "Use when a question concerns how agents behave in practice, information asymmetry, or student dependence on agents.",
    "citations": 46
  },
  {
    "id": "ref-beech-2017-migration-industry",
    "group": "reference",
    "topic": "Visas and migration policy",
    "title": "Adapting to change in the higher education system: international student mobility as a migration industry",
    "authors": [
      "Suzanne E. Beech"
    ],
    "year": 2017,
    "venue": "Journal of Ethnic and Migration Studies",
    "link": "https://consensus.app/papers/details/w:ab2783f4-43af-45ea-9473-286423cfcbea/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "Of late there has been considerable interest in understanding international student mobility, and this has tended to focus on the perspective of the students who take part in this mobility. However, international students are part of a considerable migration industry comprised of international student recruitment teams, international education agents and other institutions selling an education overseas (such as the British Council in a UK context) and as yet there is little research which analyses these relationships. This paper investigates a series of interviews with international office staff to examine the methods they use to recruit international students, and in particular the relationship that they have with international education agents who work with them on a commission basis. It focuses on recent changes to the UK visa system which have led to a decline in the numbers of Indian students choosing to study towards a UK higher education. However, it also reveals that some universities have managed to avoid this trend. This paper investigates why this is the case, demonstrating that there is a need to think about the intersections between migration industries, visa regulations and international student mobility.",
    "use": "Use when a visa rule changes in a destination country and the university needs to understand how recruitment and agents respond.",
    "citations": 266
  },
  {
    "id": "ref-gonnot-2024-visa-canada",
    "group": "reference",
    "topic": "Visas and migration policy",
    "title": "Visa policy and international student migration: evidence from Canada",
    "authors": [
      "Jérôme Gonnot",
      "et al."
    ],
    "year": 2024,
    "venue": "Journal of Economic Geography",
    "link": "https://consensus.app/papers/details/w:efe319db-f795-4a54-94bf-bad0f3eabbf1/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "This article examines how visa policy affects international student migration. Using administrative data on community colleges in Canada, we evaluate a reform that introduced a new visa stream (the Student Partners Program, SPP) with shorter processing times and higher approval rates for student visa applicants able to demonstrate that they have the financial resources and language skills to succeed academically. Using a triple difference estimator, we find that SPP increased student migration from treated countries by 34% relative to what would have occurred without the reform, and that this effect materialized only among students from origin countries suffering from low approval rates. Moreover, we show that higher enrollment was driven in roughly equal proportions by an increase in visa approval rates and the volume of visa applications, suggesting that the policy helped reduce statistical discrimination and increased the attractiveness of treated institutions. We also leverage the SPP reform to investigate potential crowding-out effects. While inflows of international students did not reduce the number of domestic students enrolled at Canadian community colleges, the reform helped foreign enrollment outpace domestic enrollment by crowding-in international students from countries that were not eligible to SPP.",
    "use": "Use when estimating how visa approval rates and processing times change enrolment from a given country.",
    "citations": 5
  },
  {
    "id": "ref-shih-2017-crowd-out",
    "group": "reference",
    "topic": "Education economics",
    "title": "Do international students crowd-out or cross-subsidize Americans in higher education?",
    "authors": [
      "Kevin Shih"
    ],
    "year": 2017,
    "venue": "Journal of Public Economics",
    "link": "https://consensus.app/papers/details/w:7e5e4297-7b0e-4594-bfb9-9cfd752de4f3/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "Recent growth in international enrollment at U.S. universities has raised controversy. While critics accuse international students of displacing American students, university administrators have argued that they provide much needed tuition revenue. This paper examines how international students impact domestic enrollment, focusing on a unique boom and bust in international matriculation into U.S. graduate programs from 1995 to 2005. Overall foreign students appear to increase domestic enrollment. This positive effect is linked to cross-subsidization, whereby high net tuition payments from foreign students help subsidize the cost of enrolling additional domestic students.",
    "use": "Use when someone asks whether international students take places from domestic students.",
    "citations": 122
  },
  {
    "id": "ref-machin-murphy-2017-crowding-out",
    "group": "reference",
    "topic": "Education economics",
    "title": "Paying out and crowding out? The globalization of higher education",
    "authors": [
      "Stephen J. Machin",
      "Richard Murphy"
    ],
    "year": 2017,
    "venue": "Journal of Economic Geography",
    "link": "https://consensus.app/papers/details/w:7e60e12b-6f07-4864-b4fb-8eef429009f8/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "We investigate the rapid influx of overseas students into UK higher education and the impact on the number of domestic students. Using administrative data since 1994/5, we find no evidence of crowd out of domestic undergraduate students and indications of increases in the domestic numbers of postgraduate students as overseas enrolments have grown. We interpret this as a cross-subsidisation and establish causal findings using two methods. Firstly, we use the historical share of students from a sending country attending a university department as a shift-share instrument to predict enrolment patterns. Secondly, we use a change in Chinese visa regulations and exchange rates in combination with strong subject preferences as a predictor of overseas student growth.",
    "use": "Use for UK evidence on international fee income and domestic places.",
    "citations": 55
  },
  {
    "id": "ref-bound-2021-globalization-postsecondary",
    "group": "reference",
    "topic": "Education economics",
    "title": "The Globalization of Postsecondary Education: The Role of International Students in the US Higher Education System",
    "authors": [
      "John Bound",
      "Breno Braga",
      "Gaurav Khanna",
      "Sarah Turner"
    ],
    "year": 2021,
    "venue": "Journal of Economic Perspectives 35(1)",
    "link": "https://doi.org/10.1257/jep.35.1.163",
    "linkLabel": "DOI 10.1257/jep.35.1.163",
    "access": "citation",
    "abstract": "In the four decades since 1980, U.S. colleges and universities have seen the number of students from abroad quadruple. This rise in enrollment and degree attainment affects the global supply of highly educated workers, the flow of talent to the U.S. labor market, and the financing of U.S. higher education. Yet, the impacts are far from uniform, with significant differences evident by level of study and type of institution. The determinants of foreign flows to U.S. colleges and universities reflect both changes in student demand from abroad and the variation in market circumstances of colleges and universities, with visa policies serving a mediating role. The consequences of these market mechanisms impact global talent development, the resources of colleges and universities, and labor markets in the U.S. and countries sending students.",
    "use": "Use as an overview of why international enrolment grows, how visa policy mediates it, and what it does to university finances.",
    "citations": 233
  },
  {
    "id": "ref-bound-2016-passage-to-america",
    "group": "reference",
    "topic": "Education economics",
    "title": "A Passage to America: University Funding and International Students",
    "authors": [
      "John Bound",
      "Breno Braga",
      "Gaurav Khanna",
      "Sarah Turner"
    ],
    "year": 2016,
    "venue": "National Bureau of Economic Research working paper",
    "link": "https://consensus.app/papers/details/w:4d20c9b3-1947-40d6-b71a-8ab95ec81d80/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "The pool of students in the global economy prepared for higher education and able to pay tuition at U.S. colleges and universities has expanded markedly in the last two decades, with a particularly notable increase among potential undergraduate students from China. Given the concentration of high quality colleges and universities in the U.S., there has been a substantial increase in the demand for enrollment among students from abroad. At the same time, substantial declines in state support, driven by contractions in state budgets, have occurred at public sector universities. For such universities, declines in state appropriations force a choice between increasing tuition levels, cutting expenditures, or enrolling a greater proportion of students paying full out-of-state tuition. In this paper we present evidence showing that a significant set of public universities were able to take advantage of the expanding pool of potential students from abroad to provide a stream of tuition revenue that partially offsets declining state appropriations. Our analysis focuses on the interaction between the type of university experience demanded by students from abroad and the supply-side of the U.S. market. For the period between 1996 and 2012, we estimate that a 10% reduction in state appropriations is associated with an increase in foreign enrollment of 12% at public research universities and about 17% at the most resource-intensive public universities. Our results tell a compelling story about the link between changes in state funding and foreign enrollment in recent years. In the absence of the pool of foreign students, many universities would have faced larger cuts to expenditures and potentially greater increases in in-state tuition charges.",
    "use": "Use when a university's public funding falls and it considers international recruitment to close the gap.",
    "citations": 124
  },
  {
    "id": "ref-weber-2023-sources-of-income",
    "group": "reference",
    "topic": "Education economics",
    "title": "International Students as Sources of Income? Moving Beyond the Neoliberal Framing of Internationalization",
    "authors": [
      "Tijmen Weber",
      "et al."
    ],
    "year": 2023,
    "venue": "Journal of Studies in International Education",
    "link": "https://consensus.app/papers/details/w:e2e7d05a-3464-4b00-a634-70146f14a6ed/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "This paper focuses on international student mobility and the funding of higher education. We theorize that relying on international students for funding is stronger for institutions in developed English-speaking countries because they more often adopt marketization practices. Compared to Northern and Southern European countries, we find that they had the largest decrease in public funding and largest increase in private funding. The relative number of international students has also increased for English-speaking countries, but not for other country groupings. Furthermore, we found associations between public/private funding and international student enrollments, but these patterns were not uniform. These results show that a decrease in public funding and a reliance on international students as a source of income is not equally important everywhere. This opens new avenues for research on the marketization of higher education, including the role that differences between cultures and types of governments play in shaping international student mobility.",
    "use": "Use when weighing how much a university's budget should depend on international tuition.",
    "citations": 49
  },
  {
    "id": "ref-mazzarol-soutar-2002-push-pull",
    "group": "reference",
    "topic": "Recruitment strategy and student choice",
    "title": "\"Push-pull\" factors influencing international student destination choice",
    "authors": [
      "Tim Mazzarol",
      "Geoffrey N. Soutar"
    ],
    "year": 2002,
    "venue": "International Journal of Educational Management 16(2)",
    "link": "https://doi.org/10.1108/09513540210418403",
    "linkLabel": "DOI 10.1108/09513540210418403",
    "access": "citation",
    "abstract": "Examines the factors motivating international student choice of the host country. It describes a \"push-pull\" model motivating the student's desire to seek overseas education and influencing the decision process in selection of a final study destination. Drawing on the findings from research studies undertaken in Indonesia, Taiwan, China and India, the paper examines the factors influencing host country selection and additional research that examines the factors influencing choice of final host institution. Based on these findings the paper argues that economic and social forces within the home country serve to \"push\" students abroad. However, the decision as to which host country they will select is dependent on a variety of \"pull\" factors. After drawing together the findings, the paper then examines the implications for governments and education institutions seeking to recruit international students.",
    "use": "Use as the standard model of why students choose a country and an institution, when planning recruitment messages.",
    "citations": 2510
  },
  {
    "id": "ref-gutema-2023-ism-review",
    "group": "reference",
    "topic": "Recruitment strategy and student choice",
    "title": "Exploring key themes and trends in international student mobility research: A systematic literature review",
    "authors": [
      "Dandi Merga Gutema",
      "et al."
    ],
    "year": 2023,
    "venue": "Journal of Applied Research in Higher Education",
    "link": "https://consensus.app/papers/details/w:ffe51cbe-011d-42e4-a371-e9200dcaf10c/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "Purpose: The global landscape of higher education has witnessed a steady increase in the mobility of international students, as more individuals seek diverse academic experiences and cross-cultural learning opportunities. This paper conducts a systematic literature review to investigate trends, research directions and key themes in the literature. By utilising the push-pull factor model the aim is to provide a comprehensive understanding of the factors influencing international students' choices to pursue higher education and future career opportunities abroad. Design/methodology/approach: A systematic literature review approach was applied. The selection was made using PRISMA framework-based inclusion and exclusion criteria. The review includes 43 publications from 2010 to 2022. Findings: The review results revealed five themes of scholarly conversations labelled as (1) betterment of life, (2) policy of the host country, (3) role of institutions, (4) return to home country and (5) social, economic, environmental, individual and cultural factors. The findings emphasise on the significance of factors such as the quality of education, visa requirements, academic reputation, tuition fees, availability of scholarships, job opportunities, social, economic, environmental, individual and cultural factors. The paper also identifies language barriers, visa policies and social integration difficulties as major barriers to international students' stay in the host country after graduation.",
    "use": "Use for a recent summary of what drives student choice and what makes students leave after graduation.",
    "citations": 170
  },
  {
    "id": "ref-ergin-kocaturk-2026-turkey-pull",
    "group": "reference",
    "topic": "Recruitment strategy and student choice",
    "title": "Pull or Pull-er: Differentiating Stronger and Weaker Pull Factors for International Students Choosing Turkey as a Study Destination",
    "authors": [
      "Hatice Ergin-Kocaturk",
      "et al."
    ],
    "year": 2026,
    "venue": "Open Cultural Studies",
    "link": "https://consensus.app/papers/details/w:75b39481-a874-406c-9986-9f30cdbcb17a/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "International student mobility has become an increasingly important dimension of higher education internationalization, particularly for emerging destination countries such as Turkey. This study investigates the key factors influencing international university students' decisions to choose Turkey as a study destination and examines how these motivations vary according to students' regions of origin. Data were collected using the 3-Key Rationalization Survey for Incoming International Students, a 23-item instrument designed to assess behavioral beliefs, normative beliefs, and perceived behavioral control based on the Theory of Planned Behavior. The sample of the study consisted of 3,554 international students enrolled at 30 universities across Turkey. The findings reveal that the primary reasons for preferring Turkey include the opportunity to study abroad, perceived cultural proximity, and favorable comparisons between Turkey's higher education system and that of students' home countries. Notably, the results indicate notable regional differences in decision-making patterns. Students from conflict-affected regions, Turkic states, and Eastern Europe tended to base their choices more strongly on normative beliefs and perceived social expectations. In contrast, students from African and Asian countries were more influenced by personal attitudes and perceived educational benefits. These findings highlight the significant role of cultural, social, and contextual factors in shaping international students' mobility decisions, providing valuable insights for higher education policy and international recruitment strategies in Turkey.",
    "use": "Use for Turkish universities planning recruitment by region of origin. Recent and not yet widely cited, but large (3,554 students, 30 universities).",
    "citations": 1
  },
  {
    "id": "ref-wen-hu-2018-regional-hub",
    "group": "reference",
    "topic": "Recruitment strategy and student choice",
    "title": "The Emergence of a Regional Education Hub: Rationales of International Students' Choice of China as the Study Destination",
    "authors": [
      "Wen Wen",
      "et al."
    ],
    "year": 2018,
    "venue": "Journal of Studies in International Education",
    "link": "https://consensus.app/papers/details/w:014622da-18c1-4683-b19d-fa05ec8e7a30/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "Although Mainland China is commonly perceived as a major sending country of international students, it is often overlooked as an important receiving country of international students. In order to address this gap in the literature, this study seeks to explain why international students from the city of Beijing chose China as their study abroad destination. An updated push-pull model is proposed to explain their rationale to study in China. Findings reveal that the quality reputation of China's higher education (HE) is the major pulling force of international mobility to China, while the booming economy escalates its HE reputation and has become the driver of China's emerging regional hub appearance. However, China's contemporary culture does not function as a pulling force due to its vagueness and ambiguity. This research also deepens our understanding of the dynamic and complex relationship between the state, international relations, HE, and individuals in the context of globalization.",
    "use": "Use when an emerging destination (such as Turkey) wants to position itself as a regional hub.",
    "citations": 271
  },
  {
    "id": "ref-altbach-2015-pursuit-commercialized",
    "group": "reference",
    "topic": "Law and regulation of education agents",
    "title": "The Pursuit of International Students in a Commercialized World",
    "authors": [
      "Philip G. Altbach",
      "et al."
    ],
    "year": 2015,
    "venue": "International Higher Education",
    "link": "https://consensus.app/papers/details/w:f0feb8fd-4261-46fa-9588-967ae0ed2d9b/",
    "linkLabel": "Paper record",
    "access": "citation",
    "abstract": "The use of agents and recruiters are increasingly common by universities to attract international students. This article focuses on some of the criticisms and problems related to agents and recruiters, and points to ways that universities and governments can best serve their own needs as well as the needs of prospective students.",
    "use": "Use for a short, widely read critique of commission-based agent recruitment.",
    "citations": 33
  }
];

/** Plain text that is indexed in the Data Library for one paper. */
export function researchPaperText(p: ResearchPaper): string {
  const lines: string[] = [];
  lines.push(`${p.title}.`);
  lines.push(`Authors: ${p.authors.join(', ')}. ${p.venue}${p.group === 'reference' ? ` (${p.year})` : ''}.`);
  lines.push(
    p.access === 'full-text'
      ? 'Full text included.'
      : `Citation and abstract only; the full paper is at ${p.link ?? 'the publisher'}.`
  );
  if (p.group === 'own' && p.venue.toLowerCase().includes('working paper')) {
    lines.push('This is an unpublished working paper; its findings are not yet peer reviewed.');
  }
  if (p.abstract) lines.push(`Abstract: ${p.abstract}`);
  if (p.summary) lines.push(p.summary);
  if (p.keyFindings?.length) {
    lines.push(`Key findings${p.findingsSource ? ` (${p.findingsSource})` : ''}: ${p.keyFindings.join(' ')}`);
  }
  if (p.use) lines.push(`When to use it: ${p.use}`);
  if (p.keywords?.length) lines.push(`Keywords: ${p.keywords.join(', ')}.`);
  return lines.join('\n\n');
}
