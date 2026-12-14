import { Injectable } from '@angular/core';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import * as route from '@arcgis/core/rest/route';
import FeatureSet from '@arcgis/core/rest/support/FeatureSet';
import RouteParameters from '@arcgis/core/rest/support/RouteParameters';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';

const ROUTE_SERVICE_URL = 'https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World';

export interface RouteInfo {
  graphic: Graphic;
  minutes: number | null;
  kilometers: number | null;
}

/**
 * Driving route from the user to a spot (T9). Each call uses ArcGIS credits (risk R3),
 * so it only runs when the user asks for it.
 */
@Injectable({ providedIn: 'root' })
export class RoutingService {
  async solve(from: Point, to: Point): Promise<RouteInfo> {
    const params = new RouteParameters({
      stops: new FeatureSet({ features: [new Graphic({ geometry: from }), new Graphic({ geometry: to })] }),
      returnDirections: false,
      returnRoutes: true,
    });
    const result = await route.solve(ROUTE_SERVICE_URL, params);
    const routeGraphic = result.routeResults.at(0)?.route;
    if (!routeGraphic) {
      throw new Error('Serviciul de rutare nu a întors nicio rută.');
    }
    routeGraphic.symbol = new SimpleLineSymbol({ color: [64, 156, 255, 0.9], width: 4 });
    const attributes = routeGraphic.attributes ?? {};
    return {
      graphic: routeGraphic,
      minutes: attributes['Total_TravelTime'] ?? attributes['Total_Minutes'] ?? null,
      kilometers: attributes['Total_Kilometers'] ?? null,
    };
  }
}
