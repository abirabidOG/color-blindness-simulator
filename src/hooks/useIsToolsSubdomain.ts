import { useLocation } from 'react-router-dom';

const MAIN_SITE_ORIGIN = 'https://www.abidmahmud.cv';
const TOOLS_SITE_ORIGIN = 'https://tools.abidmahmud.cv';

const TOOL_SSR_PREFIXES = [
  '/tools',
  '/webptools',
  '/logo-kit',
  '/image-resizer',
  '/palette-extractor',
  '/color-palette-extractor',
  '/svg-optimizer',
  '/linetrace',
  '/pattern-maker',
  '/favicon-generator',
  '/contrast-checker',
  '/color-converter',
  '/remove-white-background',
  '/color-shades',
  '/css-gradient',
  '/gradient-generator',
  '/type-scale',
  '/color-blindness-simulator',
  '/color-blindness',
  '/pdf-to-jpg',
  '/extract-images-from-pdf',
  '/box-shadow',
  '/svg-wave-generator',
  '/clamp-generator',
  '/font-pairing-generator',
  '/unit-converter',
];

export function useIsToolsSubdomain(): {
  isTools: boolean;
  mainUrl: (path: string) => string;
  toolsUrl: (path?: string) => string;
} {
  const location = useLocation();

  let isTools = false;

  if (typeof window !== 'undefined') {
    isTools =
      window.location.hostname === 'tools.abidmahmud.cv' ||
      window.location.hostname.startsWith('tools.');
  }

  // Match the exact same isTools state during SSR/prerender so hydrateRoot sees identical links
  if (
    !isTools &&
    TOOL_SSR_PREFIXES.some(
      (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
    )
  ) {
    isTools = true;
  }

  const mainUrl = (path: string) => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return isTools ? `${MAIN_SITE_ORIGIN}${cleanPath}` : cleanPath;
  };

  const toolsUrl = (path = '/') => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return isTools ? cleanPath : `${TOOLS_SITE_ORIGIN}${cleanPath}`;
  };

  return { isTools, mainUrl, toolsUrl };
}
