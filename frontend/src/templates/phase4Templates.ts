import { parseMermaidFlowchart } from '@/canvas/mermaid'
import type { FlowchartTemplateDefinition } from './types'

function buildFromMermaid(mermaid: string, title: string) {
	const parsed = parseMermaidFlowchart(mermaid)
	return {
		...parsed.scene,
		meta: { ...parsed.scene.meta, title },
	}
}

export const PHASE4_TEMPLATES: FlowchartTemplateDefinition[] = [
	{
		id: 'system-architecture',
		title: 'System Architecture',
		category: 'Data & Architecture',
		description: 'Web client, API gateway, services, queue, cache, and primary database.',
		nodeCount: 7,
		connectorCount: 7,
		keywords: ['architecture', 'system', 'api', 'database', 'redis', 'microservices'],
		palette: {
			name: 'Sky',
			accent: '#0284c7',
			swatches: ['#e0f2fe', '#dbeafe', '#ede9fe', '#dcfce7'],
		},
		buildScene: (title = 'System Architecture') =>
			buildFromMermaid(
				`flowchart LR
Client([Web / Mobile Client]) --> GW[API Gateway]
GW --> Auth[Auth Service]
GW --> Core[Core App Server]
Core --> Cache[(Redis Cache)]
Core --> DB[(Primary DB)]
Core -.-> Queue[Background Queue]`,
				title,
			),
	},
	{
		id: 'api-sequence',
		title: 'API Request Flow',
		category: 'Engineering',
		description: 'Authentication, validation, cache lookup, DB query, and JSON response.',
		nodeCount: 6,
		connectorCount: 6,
		keywords: ['api', 'request', 'rest', 'sequence', 'auth', 'http'],
		palette: {
			name: 'Indigo',
			accent: '#4f46e5',
			swatches: ['#e0e7ff', '#fef3c7', '#ede9fe', '#dcfce7'],
		},
		buildScene: (title = 'API Request Flow') =>
			buildFromMermaid(
				`flowchart TD
Req([HTTP Request]) --> Auth{Valid Token?}
Auth -->|No| Unauth([401 Unauthorized])
Auth -->|Yes| Validate[Validate Payload]
Validate --> DB[(Query / Mutate DB)]
DB --> Resp([200 JSON Response])`,
				title,
			),
	},
	{
		id: 'mind-map-product',
		title: 'Product Mind Map',
		category: 'Product & Growth',
		description: 'Central product vision branching into features, growth, ops, and metrics.',
		nodeCount: 7,
		connectorCount: 6,
		keywords: ['mindmap', 'brainstorm', 'product', 'ideas', 'strategy'],
		palette: {
			name: 'Emerald',
			accent: '#059669',
			swatches: ['#dcfce7', '#fef3c7', '#dbeafe', '#fce7f3'],
		},
		buildScene: (title = 'Product Mind Map') =>
			buildFromMermaid(
				`flowchart LR
Core((Product Vision)) --> UX[User Experience]
Core --> Tech[Platform & Tech]
Core --> Growth[Growth & GTM]
UX --> Onboarding[Fast Onboarding]
Tech --> Perf[60fps Performance]
Growth --> Docs[Community & Docs]`,
				title,
			),
	},
	{
		id: 'erd-commerce',
		title: 'ERP / Commerce ERD',
		category: 'Data & Architecture',
		description: 'Core entities linking Customers, Orders, Order Items, Products, and Invoices.',
		nodeCount: 5,
		connectorCount: 4,
		keywords: ['erd', 'database', 'schema', 'doctype', 'commerce', 'relations'],
		palette: {
			name: 'Violet',
			accent: '#7c3aed',
			swatches: ['#ede9fe', '#dbeafe', '#fef3c7', '#dcfce7'],
		},
		buildScene: (title = 'ERP / Commerce ERD') =>
			buildFromMermaid(
				`flowchart LR
Customer[(Customer)] -->|places| Order[(Sales Order)]
Order -->|contains| Item[(Order Item)]
Item -->|references| Product[(Item Master)]
Order -->|generates| Invoice[(Sales Invoice)]`,
				title,
			),
	},
	{
		id: 'user-journey',
		title: 'User Journey Map',
		category: 'Product & Growth',
		description: 'End-to-end journey from discovery and trial through activation and advocacy.',
		nodeCount: 6,
		connectorCount: 5,
		keywords: ['journey', 'ux', 'customer', 'funnel', 'retention'],
		palette: {
			name: 'Amber',
			accent: '#d97706',
			swatches: ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3'],
		},
		buildScene: (title = 'User Journey Map') =>
			buildFromMermaid(
				`flowchart LR
Discover([Discover]) --> Evaluate[Explore Templates]
Evaluate --> Signup[Create Account]
Signup --> First[First Flowchart]
First --> Share[Share with Team]
Share --> Advocate([Power User])`,
				title,
			),
	},
	{
		id: 'release-workflow',
		title: 'Release Checklist Flow',
		category: 'Operations',
		description: 'Structured release workflow covering QA, staging sign-off, deploy, and monitor.',
		nodeCount: 6,
		connectorCount: 6,
		keywords: ['release', 'workflow', 'qa', 'deploy', 'operations'],
		palette: {
			name: 'Teal',
			accent: '#0d9488',
			swatches: ['#ccfbf1', '#fef3c7', '#dbeafe', '#dcfce7'],
		},
		buildScene: (title = 'Release Checklist Flow') =>
			buildFromMermaid(
				`flowchart TD
Start([Freeze Branch]) --> QA[Run QA Suite]
QA --> Pass{All Checks Pass?}
Pass -->|No| Fix[Fix & Retest]
Fix --> QA
Pass -->|Yes| Deploy[Deploy Production]
Deploy --> Monitor([Monitor Metrics])`,
				title,
			),
	},
]
