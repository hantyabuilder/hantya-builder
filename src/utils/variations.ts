import { CodeArtifact, CodeVariation } from '../types';
import { detectFilename } from './filenameDetector';

export function parseVariationsFromText(content: string): CodeVariation[] {
  if (!content) return [];

  // Split content by headings like ### Approach 1, ### Variation 1, ### Pendekatan 1, etc.
  const regexHeader = /(?:#{2,3})\s*(?:Approach|Variation|Pendekatan|Opsi|Option)\s*([1-3])[:\-]?\s*([^\n]*)/gi;
  
  const matches = [...content.matchAll(regexHeader)];
  if (matches.length < 2) {
    return [];
  }

  const variations: CodeVariation[] = [];

  for (let i = 0; i < matches.length; i++) {
    const currentMatch = matches[i];
    const startIndex = currentMatch.index!;
    const endIndex = i < matches.length - 1 ? matches[i + 1].index! : content.length;
    
    const sectionText = content.slice(startIndex, endIndex);
    const variationNum = currentMatch[1] || String(i + 1);
    const variationTitle = currentMatch[2]?.trim() || `Pendekatan / Variasi ${variationNum}`;

    // Extract artifacts within this section
    const codeBlockRegex = /```([a-zA-Z0-9_+#-]*)\s*\n?([\s\S]*?)```/g;
    let codeMatch;
    const extractedArts: CodeArtifact[] = [];
    let artCount = 1;

    while ((codeMatch = codeBlockRegex.exec(sectionText)) !== null) {
      const rawLang = (codeMatch[1] || '').trim().toLowerCase();
      const rawCode = codeMatch[2] || '';

      const cleanedCode = rawCode
        .replace(/^```[a-zA-Z0-9_+#-]*\n?/, '')
        .replace(/\n?```$/, '')
        .replace(/[\uFEFF\u200B]/g, '')
        .trim();

      if (!cleanedCode) continue;

      const lang = rawLang || 'plaintext';
      const extMap: Record<string, string> = {
        tsx: 'tsx',
        jsx: 'jsx',
        typescript: 'ts',
        ts: 'ts',
        javascript: 'js',
        js: 'js',
        html: 'html',
        css: 'css',
        json: 'json',
        svg: 'svg',
        python: 'py',
        py: 'py',
        sql: 'sql',
        sh: 'sh',
        bash: 'sh',
        md: 'md',
        markdown: 'md',
      };

      const ext = extMap[lang] || (lang !== 'plaintext' ? lang : 'txt');

      extractedArts.push({
        id: `var_${variationNum}_art_${artCount}_${Date.now()}`,
        filename: detectFilename(cleanedCode, lang, artCount),
        language: lang,
        code: cleanedCode,
      });
      artCount++;
    }

    // Get description (text before first code block or first 150 chars)
    const firstCodeIndex = sectionText.indexOf('```');
    const descText = (firstCodeIndex !== -1 ? sectionText.slice(currentMatch[0].length, firstCodeIndex) : sectionText.slice(currentMatch[0].length))
      .replace(/[#*_`]/g, '')
      .trim()
      .slice(0, 200);

    variations.push({
      id: `variation_${variationNum}_${Date.now()}`,
      title: variationTitle,
      description: descText || `Pendekatan desain dan implementasi alternatif ke-${variationNum}`,
      artifacts: extractedArts,
      rawContent: sectionText,
    });
  }

  return variations.length >= 2 ? variations : [];
}
