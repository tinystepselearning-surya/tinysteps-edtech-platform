import {renderToString} from 'react-dom/server';
import {PublicAcademy} from './PublicAcademy';
import {publicMetadata} from './public-catalogue';
import {loadView} from './view-modules';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
export async function render(view:ReviewView){if(!publicMetadata(view).indexable)throw Error('Session route cannot be prerendered');const initialModules=await loadView(view);return renderToString(<PublicAcademy initialView={view} initialModules={initialModules}/>);}
