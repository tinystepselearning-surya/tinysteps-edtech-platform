import {renderToString} from 'react-dom/server';
import {PublicAcademy} from './PublicAcademy';
import {publicMetadata} from '../../../packages/academy/site/public-routes';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
export function render(view:ReviewView){if(!publicMetadata(view).indexable)throw Error('Session route cannot be prerendered');return renderToString(<PublicAcademy initialView={view} prerendered/>);}
