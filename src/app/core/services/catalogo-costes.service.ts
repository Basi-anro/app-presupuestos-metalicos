import { CatalogoCostes, PartidaCoste } from '../models/costes.model';
import catalogoData from '../data/catalogo-costes.json';

/**
 * Acceso al catálogo de costes unitarios (apartado 6 del spec). Lógica
 * pura: no depende de Angular ni de Ionic. El JSON se importa estáticamente
 * (resolveJsonModule), por lo que no hay I/O ni HttpClient.
 *
 * El cast `as unknown as CatalogoCostes` es necesario porque TypeScript
 * infiere `coeficienteK` como `string` desde el JSON, no como el literal
 * 'cimentacion' | 'estructura' | 'resto'.
 */
export class CatalogoCostesService {
  private readonly catalogo: CatalogoCostes =
    catalogoData as unknown as CatalogoCostes;

  obtenerCatalogo(): CatalogoCostes {
    return this.catalogo;
  }

  obtenerPartida(codigo: string): PartidaCoste | undefined {
    return this.catalogo.partidas.find((p) => p.codigo === codigo);
  }

  obtenerPartidasPorCapitulo(capitulo: string): PartidaCoste[] {
    return this.catalogo.partidas.filter((p) => p.capitulo === capitulo);
  }
}
