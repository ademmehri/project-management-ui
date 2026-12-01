import { describe, expect, it } from 'vitest';

import { escapeXml } from './employee.service';

describe('escapeXml', () => {
  it('échappe les caractères spéciaux du texte saisi avant l’envoi SOAP', () => {
    expect(escapeXml('C# & <Angular> "SSR" l\'app')).toBe('C# &amp; &lt;Angular&gt; &quot;SSR&quot; l&apos;app');
  });
});
