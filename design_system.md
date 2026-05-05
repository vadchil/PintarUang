---
name: PintarUang
colors:
  surface: '#f9f9ff'
  surface-dim: '#d8d9e3'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3fd'
  surface-container: '#ecedf7'
  surface-container-high: '#e6e7f2'
  surface-container-highest: '#e1e2ec'
  on-surface: '#191b23'
  on-surface-variant: '#424754'
  inverse-surface: '#2e3038'
  inverse-on-surface: '#eff0fa'
  outline: '#727785'
  outline-variant: '#c2c6d6'
  surface-tint: '#005ac2'
  primary: '#0058be'
  on-primary: '#ffffff'
  primary-container: '#2170e4'
  on-primary-container: '#fefcff'
  inverse-primary: '#adc6ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#994100'
  on-tertiary: '#ffffff'
  tertiary-container: '#c05400'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdbca'
  tertiary-fixed-dim: '#ffb690'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#783200'
  background: '#f9f9ff'
  on-background: '#191b23'
  surface-variant: '#e1e2ec'
typography:
  display-lg:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-sm:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.02em
  caption:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin-mobile: 20px
  margin-desktop: 40px
---

## Brand & Style

This design system is built on a **Corporate Modern** aesthetic with a strong emphasis on **Humanism**. It seeks to bridge the gap between rigorous financial management and approachable, personal guidance. The primary goal is to foster a sense of "financial wellness" rather than just accounting.

The interface utilizes a soft-touch minimalism, characterized by high-quality whitespace, rounded geometry, and a refined card-based architecture. It avoids the coldness often associated with banking through the use of vibrant primary blues and warm accent colors that celebrate financial milestones. The emotional response should be one of confidence, clarity, and optimism.

## Colors

The palette is anchored by a vibrant, friendly blue that serves as the primary interactive signal. The background uses a very light, cool neutral to reduce eye strain and allow cards to pop.

- **Primary Blue:** Used for call-to-action buttons, active states, and key progress indicators.
- **Semantic Accents:** Colors are assigned to specific financial categories—Green for savings and growth, Orange for flexible spending ("wants"), and Indigo for essential "needs."
- **Neutrals:** We use a tiered system of grays to establish hierarchy, with the darkest tones reserved for primary headings and mid-tones for supportive metadata.

## Typography

This design system utilizes **Manrope** for its balanced, modern, and trustworthy characteristics. It offers excellent legibility at small sizes (essential for transaction lists) while maintaining a distinct personality in large headlines.

- **Hierarchy:** We use semi-bold and bold weights for financial figures and headers to ensure they are the first thing a user sees.
- **Line Height:** Generous leading is applied to body text to prevent the "data-heavy" look common in finance apps, ensuring the UI feels airy and manageable.
- **Numbers:** Tabular figures should be enabled where possible to ensure that currency amounts align vertically in lists and tables.

## Layout & Spacing

The layout philosophy follows a **Fluid Grid** model with high-density vertical rhythm. 

- **Grid:** On mobile, a 4-column system is used; on desktop, a 12-column system. 
- **Card-Based Layout:** Content is grouped into logical units using cards. These cards should have consistent padding (24px) to provide a "breathable" feel.
- **Spacing Rhythm:** Use a 4px/8px incremental scale. Elements within a card use 8px or 12px gaps, while major sections on the page are separated by 32px or more.

## Elevation & Depth

Depth is achieved through **Ambient Shadows** and tonal layering. This creates a tactile feel without the clutter of heavy borders.

- **Surface Levels:** The main background is the lowest level. Cards sit on top of this with a subtle, diffused shadow (0px 4px 20px rgba(0, 0, 0, 0.05)).
- **Active State:** Elements like the primary blue "Total Savings" card use a soft outer glow or a colored shadow tinted with the primary blue to indicate importance.
- **Interaction:** Buttons should subtly lift (increased shadow spread) or scale down (98%) on press to provide physical feedback to the user.

## Shapes

The shape language is defined by large, friendly radii. This softness is a key differentiator from traditional, "sharp" banking institutions.

- **Standard Radius:** 16px for most cards and containers.
- **Large Radius:** 24px for top-level feature cards (like the savings goal card).
- **Interactive Elements:** Buttons and input fields use a slightly smaller radius (12px) to feel more precise but still integrated with the overall soft aesthetic.
- **Pill Shapes:** Used for status badges, tags, and the central FAB (Floating Action Button).

## Components

- **Cards:** The primary container. Cards should feature a white background, 16px-24px corners, and subtle shadows. Transaction cards in a list should be separated by a simple 1px divider or 8px vertical gap.
- **Primary Buttons:** Solid primary blue fill, white text, 12px-16px corner radius. Use 16px padding on the Y-axis for a "chunky," tappable feel.
- **Sliders:** Use a thick track with a prominent white circular thumb. The thumb should have a soft shadow to suggest it sits above the track.
- **Chips/Badges:** Small, pill-shaped elements with low-opacity background fills (e.g., 10% opacity of the accent color) and high-contrast text.
- **Input Fields:** Soft gray borders (or no border with a very light gray fill) that transition to a blue border on focus.
- **Progress Bars:** Rounded ends on both the track and the fill. The fill should use the primary blue or relevant category accent color.