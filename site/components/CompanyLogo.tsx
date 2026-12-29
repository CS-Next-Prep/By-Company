'use client';

interface CompanyLogoProps {
  logo: string | null;
  displayName: string;
  size?: 'sm' | 'lg';
}

export default function CompanyLogo({ logo, displayName, size = 'sm' }: CompanyLogoProps) {
  const initials = displayName
    .split(/[\s\-]+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className={`company-logo-wrap${size === 'lg' ? ' lg' : ''}`} aria-hidden="true">
      {logo ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={logo}
          alt={`${displayName} logo`}
          loading="lazy"
          onError={(e) => {
            const target = e.currentTarget;
            target.style.display = 'none';
            const monogram = target.nextElementSibling;
            if (monogram) (monogram as HTMLElement).style.display = 'block';
          }}
        />
      ) : null}
      <span
        className="company-monogram"
        style={{ display: logo ? 'none' : 'block' }}
        aria-label={`${displayName} monogram`}
      >
        {initials}
      </span>
    </div>
  );
}
