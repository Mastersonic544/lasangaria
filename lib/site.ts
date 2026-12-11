// Domains belong to the same verified La Sangria project.
export const productionOrigin='https://lasangriacocktailstudio.com';
const vercelAlias='https://lasangaria.vercel.app';
export const siteURL=()=>process.env.VERCEL?productionOrigin:process.env.PUBLIC_SITE_URL;
export function allowsOrigin(origin:string){
 return origin===process.env.APP_ORIGIN||(Boolean(process.env.VERCEL)&&(origin===productionOrigin||origin===vercelAlias));
}
