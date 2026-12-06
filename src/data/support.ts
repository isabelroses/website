export interface SupportLink {
  name: string;
  description: string;
  href: string;
}

export const SUPPORT_LINKS: SupportLink[] = [
  {
    name: "ko-fi",
    description: "buy me a coffee, one-off or monthly.",
    href: "https://ko-fi.com/isabelroses",
  },
  {
    name: "github sponsors",
    description: "sponsor me directly through github.",
    href: "https://github.com/sponsors/isabelroses",
  },
];

export interface CryptoOption {
  name: string;
  address: string;
  icon: string;
}

export const CRYPTO_OPTIONS: CryptoOption[] = [
  {
    name: "bitcoin",
    address: "bc1qu8e5xefa0f6vrfy2rp6n8k2usgph9vkqz33ul3",
    icon: "fa7-brands:bitcoin",
  },
  {
    name: "ethereum",
    address: "0xAe39F3172dD4075AaE695824Fbc702c096218C7a",
    icon: "fa7-brands:ethereum",
  },
  {
    name: "monero",
    address:
      "45pYxmERBuf7e8hT1MSUthML3fs8puswxSeTCm9AMq3oij1PCjxo4cqiJBKEmi2v71MJGMeXgKAr6f6p7sLE5LSzS338zJz",
    icon: "fa7-brands:monero",
  },
];
