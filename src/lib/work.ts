type Work = {
  title: string;
  company: string;
};

const separators = [' @', ' at ', ' @ ', ' | ', ' - ', ', '];

/** `https://www.acme.example/about` to `acme.example`. Empty when there is no usable domain. */
export function readDomain(website: string): string {
  const trimmed = website.trim();
  if (trimmed === '') return '';
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) === true ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return host.includes('.') === true ? host : '';
  } catch {
    return '';
  }
}

function cleanCompany(text: string): string {
  return text
    .replace(/^@/, '')
    .split(/[|.,;!\n]/)[0]
    .trim()
    .slice(0, 60);
}

function companyFromDomain(domain: string): string {
  if (domain === '') return '';
  const [name] = domain.split('.');
  return name !== undefined ? name.charAt(0).toUpperCase() + name.slice(1) : '';
}

/**
 * A title and company read from an X bio, which has no such fields: "Head of Growth @Acme"
 * or "Founder at Acme". A best effort that leaves a part empty rather than guess, with the
 * website's domain standing in for a missing company.
 */
export function readWork(bio: string, website: string): Work {
  const firstLine = bio.split('\n')[0].trim();
  const domainCompany = companyFromDomain(readDomain(website));
  for (const separator of separators) {
    const index = firstLine.toLowerCase().indexOf(separator);
    if (index <= 0) continue;
    const title = firstLine.slice(0, index).trim().slice(0, 60);
    const company = cleanCompany(firstLine.slice(index + separator.length));
    if (company !== '') return { title, company };
  }
  return { title: '', company: domainCompany };
}
