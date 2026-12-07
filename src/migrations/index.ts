import * as migration_20261115_093858_initial from './20261115_093858_initial';
import * as migration_20261115_100000_search_index from './20261115_100000_search_index';
import * as migration_20261207_090000_importable_product_specs from './20261207_090000_importable_product_specs';

export const migrations = [
  {
    up: migration_20261115_093858_initial.up,
    down: migration_20261115_093858_initial.down,
    name: '20261115_093858_initial'
  },
  {
    up: migration_20261115_100000_search_index.up,
    down: migration_20261115_100000_search_index.down,
    name: '20261115_100000_search_index'
  },
  {
    up: migration_20261207_090000_importable_product_specs.up,
    down: migration_20261207_090000_importable_product_specs.down,
    name: '20261207_090000_importable_product_specs'
  },
];
