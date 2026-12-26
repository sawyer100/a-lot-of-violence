import type { LabScript } from './types.ts'

/**
 * Joins scripts into one file that runs them in order.
 * Each one keeps its own scope, and one that crashes does not stop the rest.
 */
export function weld(scripts: LabScript[]): string {
  if (!scripts.length) return ''
  const parts = scripts.map((script) => {
    const body = script.code.replace(/^\s*(["'])use worker\1;?\s*/, '').trim()
    return `// ${script.name}\ntry {\n(function () {\n${body}\n})();\n} catch (error) {\n  console.log(${JSON.stringify(script.name + ' crashed')}, String(error));\n}\n`
  })
  return `"use worker";\n\n// Welded: ${scripts.map((script) => script.name).join(', ')}\n\n${parts.join('\n')}`
}
