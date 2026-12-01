import type { LandingCopy } from './Language'
export const en: LandingCopy = {
  skip: 'Skip to content', nav: ['Routes', 'Packages', 'How it works', 'FAQ'], login: 'Sign in', language: 'Page language',
  eyebrow: 'MOBILE ADVERTISING · BUCHAREST', title: 'Your ad, on the move through Bucharest.', lead: 'Choose your budget and route. We run your ad, and you track every confirmed playback.', cta: 'Create a free campaign', credit: '50 lei initial credit for your first campaign',
  truck: 'YOUR BRAND · ON THREE SCREENS', truckNote: 'Animated van wireframe', pause: 'Pause animation', play: 'Play animation',
  routesTitle: 'Two routes. An entire city on the move.', routesLead: 'Explore the circuit before choosing. Daily, 08:00–22:00.', route: 'Route', stops: [['Starting point', 'City centre', 'Return'], ['Starting point', 'Alternative circuit', 'Return']], routeNote: 'Navigation diagram; the operator will provide the streets and exact itinerary.', routeCta: 'View route and configure', plusNote: 'Only want part of the route? We show you the Plus option and the new price before you confirm.',
  packagesTitle: 'Choose how much control you want over playback.', prices: ['0.50 lei', '1 leu', 'On request'], units: ['/ 10-second playback', '/ 10-second playback', 'Exclusive use'],
  features: [['One complete standard route.', 'You choose the budget and start date.', 'Completion estimated automatically.', 'Playback report in your account.'], ['Priority in eligible slots.', 'Route segment OR time window.', 'Choose your budget and number of days.', 'Playback report in your account.'], ['Custom route or area.', 'Moving or stationary.', 'Schedule agreed with the team.', 'Price and availability confirmed in the quote.']],
  packageCtas: ['Configure Start', 'Configure Plus', 'Request a quote'], tariffTitle: 'The price follows the length of your ad.', tariff: 'Start: 10 sec = 0.50 lei · 20 sec = 1 leu · 30 sec = 1.50 lei. Plus: 10 sec = 1 leu · 20 sec = 2 lei · 30 sec = 3 lei. The final calculation uses the processed material.',
  pending: 'Content for this section will follow in the wireframe.', contact: 'Contact', prototype: 'Presentation wireframe · Campaign configuration is not available yet.',

  processTitle: 'From your budget to the first playback.',
  processSteps: [
    { title: 'Calculate', text: 'Budget, creative and route, without an account.' },
    { title: 'Prepare', text: 'Confirm your email, upload and check the preview.' },
    { title: 'Confirm', text: 'Approval within 24 hours, then card payment and purchase.' },
    { title: 'Track', text: 'Confirmed playbacks, progress and reporting.' },
  ],
  faqTitle: 'Questions before your first campaign',
  questions: [
    { question: 'What counts as a playback?', answer: 'One complete playback of the ad, synchronised across all three screens. It does not represent a person reached and is not charged three times.' },
    { question: 'What does the free credit include?', answer: 'You receive 50 lei in initial credit. At checkout, you see the total, the credit applied and the remaining amount to pay through Stripe. If we cannot run the campaign, the amount returns to your account credit.' },
    { question: 'When can the campaign start?', answer: 'After payment is confirmed, we check the creatives and allocate playbacks within 24 hours. The campaign starts in your chosen window, after approval.' },
    { question: 'What if the creative needs corrections?', answer: 'You receive feedback from the team. Replace the creative, check the preview again and resubmit.' },
    { question: 'How are interruptions handled?', answer: 'Start receives an updated estimate. For Plus, we make up playbacks in eligible slots; if that is not possible, the team discusses a solution with you.' },
  ],
  footerTitle: 'Your first campaign starts with 50 lei credit.',
  footerLinks: ['Contact', 'Terms and conditions of use', 'Privacy policy', 'Cookie policy'],
  back: 'Back to the home page', pagePending: 'Content for this page will be added later.',
}
