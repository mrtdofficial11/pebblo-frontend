/**
 * Real customer quotes only, with written permission. Never invent quotes,
 * names, logos or user counts. The Testimonials section stays hidden while this is empty.
 */
export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export const testimonials: Testimonial[] = [];
