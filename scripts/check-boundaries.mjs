import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

// Use the compiler already installed for typechecking. These are source
// boundaries specific to the browser build and portable game rules.
const roots = ['apps/web/src', 'packages/domain/src', 'packages/contracts/src', 'packages/rulebook/src']
let scanned = 0
for (const root of roots) {
  for (const name of readdirSync(root, { recursive: true })) {
    if (!/\.[jt]sx?$/.test(name)) continue
    const path = join(root, name)
    const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest)
    scanned++
    function report(node, message) {
      const { line } = file.getLineAndCharacterOfPosition(node.getStart(file))
      console.error(path + ':' + (line + 1), message)
      process.exitCode = 1
    }
    function visit(node) {
      const specifier =
        ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
          ? node.moduleSpecifier
          : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
            ? node.arguments[0]
            : undefined
      if (specifier && ts.isStringLiteral(specifier)) {
        const source = specifier.text
        if (/^(node:|@vagabond\/server\b|@supabase\/|pg$|better-auth\b)|packages\/server\//.test(source))
          report(node, 'Server dependency in browser code')
        if (root !== 'apps/web/src' && /^(react\b|@mui\/)|apps\/web\//.test(source))
          report(node, 'UI dependency in shared rules')
      }
      if (
        (ts.isJsxAttribute(node) && node.name.getText(file) === 'dangerouslySetInnerHTML') ||
        (ts.isPropertyAccessExpression(node) &&
          ['innerHTML', 'outerHTML', 'insertAdjacentHTML'].includes(node.name.text))
      )
        report(node, 'Render imported content through text or React elements')
      if (
        (ts.isCallExpression(node) || ts.isNewExpression(node)) &&
        ts.isIdentifier(node.expression) &&
        ['eval', 'Function'].includes(node.expression.text)
      )
        report(node, 'Runtime code evaluation')
      ts.forEachChild(node, visit)
    }
    visit(file)
  }
}
console.log('Scanned', scanned, 'browser and shared modules')
