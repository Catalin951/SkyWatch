import { AfterViewInit, Component, ElementRef, OnDestroy, viewChild } from '@angular/core';
import esriConfig from '@arcgis/core/config';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Legend from '@arcgis/core/widgets/Legend';
import Locate from '@arcgis/core/widgets/Locate';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-map',
  template: `<div #mapDiv class="map"></div>`,
  styles: `:host { position: absolute; inset: 0; } .map { width: 100%; height: 100%; }`,
})
export class MapComponent implements AfterViewInit, OnDestroy {
  private mapDiv = viewChild.required<ElementRef<HTMLDivElement>>('mapDiv');
  private view?: MapView;

  ngAfterViewInit() {
    if (environment.arcgis.apiKey) esriConfig.apiKey = environment.arcgis.apiKey;

    const map = new Map({ basemap: 'dark-gray-vector' });
    const { poluareLuminoasa, locuriObservare } = environment.arcgis.layers;
    if (poluareLuminoasa) {
      map.add(new FeatureLayer({ url: poluareLuminoasa, title: 'Poluare luminoasă (Bortle)', opacity: 0.6 }));
    }
    if (locuriObservare) {
      map.add(new FeatureLayer({ url: locuriObservare, title: 'Locuri de observare' }));
    }

    this.view = new MapView({
      container: this.mapDiv().nativeElement,
      map,
      center: [26.1025, 44.4268], // București
      zoom: 8,
    });
    this.view.ui.add(new Legend({ view: this.view }), 'bottom-right');
    this.view.ui.add(new Locate({ view: this.view }), 'top-left');
  }

  ngOnDestroy() {
    this.view?.destroy();
  }
}
