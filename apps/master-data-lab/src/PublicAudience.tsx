import {createContext,useContext} from 'react';
export const PublicAudience=createContext(false);
export function usePublicAudience(){return useContext(PublicAudience);}
