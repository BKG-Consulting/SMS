# Professional Routing Architecture

## Problem Analysis
The current routing breaks audit context when users navigate to workflows:
- FROM: `/audits/[programId]/[auditId]/findings` 
- TO: `/auditors/corrective-actions/[nonConformityId]` ❌ Context Lost

## Solution: Context-Aware Nested Routes

### New Routing Structure
```
/audits/[programId]/[auditId]/
├── findings/
│   ├── page.tsx                                    (findings list)
│   └── [findingId]/
│       ├── page.tsx                                (finding details)
│       ├── corrective-actions/page.tsx             (workflow)
│       └── preventive-actions/page.tsx             (workflow)
└── workflows/
    ├── corrective-actions/[nonConformityId]/       (direct access)
    └── preventive-actions/[improvementId]/         (direct access)
```

### Benefits
1. **Context Preservation**: Always know which audit you're in
2. **Professional Breadcrumbs**: Audit > Findings > Corrective Actions
3. **Smooth Navigation**: Natural hierarchy
4. **Flexible Access**: Both nested and direct routes supported
5. **Better UX**: Progressive disclosure of information

### Enhanced Navigation Features
- Loading transitions between routes
- Smart breadcrumb navigation
- Progress indicators for workflows
- Context-aware back buttons
- Smooth animations
