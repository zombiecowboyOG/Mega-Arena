// Master artwork is opt-in for the enlarged Pokédex view, never battle resolution.
const expandedArtwork={
 'Butterfree-Mega': ['./dex-art/butterfree-mega.png','./dex-art/butterfree-mega-shiny.png'],
};
export function expandedDexArtworkURL(species,shiny=false){
 return expandedArtwork[species]?.[shiny?1:0]??null;
}
