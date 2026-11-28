import {renderToString} from 'react-dom/server';
import {Lab} from './Lab';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {isStaticReviewRoute} from '../../../packages/academy/site/static-review';
export function render(view:ReviewView){if(!isStaticReviewRoute(view))throw Error('Session route cannot be prerendered');return renderToString(<Lab initialView={view} prerendered/>);}
