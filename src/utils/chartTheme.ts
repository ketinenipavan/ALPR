import type { CSSProperties } from 'react';
import type { ThemeId } from '../types/alpr';

export interface ChartPalette {
  grid: string;
  axis: string;
  accent: string;
  secondary: string;
  success: string;
  warning: string;
  danger: string;
  neutral: string;
  tooltipStyle: CSSProperties;
}

/**
 * Shared Recharts color palette strictly constrained to Warm Olive, Forest Green,
 * Charcoal, Soft Amber, and Muted Red (zero blue, purple, or cyan).
 */
export function getChartPalette(themeId: ThemeId | string): ChartPalette {
  if (themeId === 'charcoal-control') {
    return {
      grid: '#373B34',
      axis: '#B1B3A9',
      accent: '#8C9B68',
      secondary: '#5B7D61',
      success: '#5B7D61',
      warning: '#D6A04A',
      danger: '#C56B62',
      neutral: '#84867D',
      tooltipStyle: {
        backgroundColor: '#252824',
        border: '1px solid #373B34',
        borderRadius: '10px',
        fontSize: '12px',
        color: '#F2F1EC',
      },
    };
  }

  if (themeId === 'warm-sand') {
    return {
      grid: '#DFDCD2',
      axis: '#6E7066',
      accent: '#405A45',
      secondary: '#78845A',
      success: '#405A45',
      warning: '#D6A04A',
      danger: '#C56B62',
      neutral: '#888A80',
      tooltipStyle: {
        backgroundColor: '#FCFBF8',
        border: '1px solid #DFDCD2',
        borderRadius: '10px',
        fontSize: '12px',
        color: '#252824',
      },
    };
  }

  return {
    grid: '#E7E6E0',
    axis: '#777970',
    accent: '#78845A',
    secondary: '#405A45',
    success: '#405A45',
    warning: '#D6A04A',
    danger: '#C56B62',
    neutral: '#8E9086',
    tooltipStyle: {
      backgroundColor: '#FFFFFF',
      border: '1px solid #E7E6E0',
      borderRadius: '10px',
      fontSize: '12px',
      color: '#252824',
    },
  };
}
