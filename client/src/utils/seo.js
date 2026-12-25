export function updatePageMeta({ title, description, canonicalPath = '/', schema = null }) {
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://SawariyaToursTravels.in';
  document.title = title;

  let descTag = document.querySelector('meta[name="description"]');
  if (!descTag) {
    descTag = document.createElement('meta');
    descTag.name = 'description';
    document.head.appendChild(descTag);
  }
  descTag.content = description;

  let canonTag = document.querySelector('link[rel="canonical"]');
  if (!canonTag) {
    canonTag = document.createElement('link');
    canonTag.rel = 'canonical';
    document.head.appendChild(canonTag);
  }
  canonTag.href = `${siteUrl}${canonicalPath}`;

  const schemaId = 'stt-jsonld';
  let scriptTag = document.getElementById(schemaId);
  if (schema) {
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = schemaId;
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(schema);
  }
}
