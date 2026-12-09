const fs = require('fs');

let content = fs.readFileSync('src/components/ChatWorkspace.tsx', 'utf8');

const regex = /<ReactMarkdown\s+components=\{\{\s*code\(\{ node, inline, className, children, \.\.\.props \}: any\) \{/m;

const replacement = `<ReactMarkdown
                components={{
                  p({ node, children, ...props }: any) {
                    return <div className="mb-4 last:mb-0" {...props}>{children}</div>;
                  },
                  pre({ node, children, ...props }: any) {
                    return <div className="my-4" {...props}>{children}</div>;
                  },
                  code({ node, inline, className, children, ...props }: any) {`;

content = content.replace(regex, replacement);

fs.writeFileSync('src/components/ChatWorkspace.tsx', content, 'utf8');
