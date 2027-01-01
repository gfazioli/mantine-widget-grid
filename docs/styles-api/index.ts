import type { StylesApiData } from '../components/styles-api.types';
import { WidgetGridGalleryStylesApi, WidgetGridStylesApi } from './WidgetGrid.styles-api';

export const STYLES_API_DATA: Record<string, StylesApiData<any>> = {
  WidgetGrid: WidgetGridStylesApi,
  WidgetGridGallery: WidgetGridGalleryStylesApi,
};
