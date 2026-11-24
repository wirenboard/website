---
article: "WBE2-I-RS232-ISO"
cover: "wbe2-i-rs232-iso/wbe2-i-rs232-iso_front.png"
catalogCover: "wbe2-i-rs232-iso/wbe2-i-rs232-iso_front.png"
documentation: "https://wiki.wirenboard.com/wiki/WBE2-I-RS232-ISO_RS-232_Extension_Module"
meta: "Модуль расширения с гальванически изолированным интерфейсом RS-232 для контроллеров Wiren Board."
keywords: "Wiren Board, RS-232, WBE2-I-RS232, модуль расширения, гальваническая изоляция, MAX232"
images: [
  ["wbe2-i-rs232-iso/wbe2-i-rs232-iso_front.png"],
  ["wbe2-i-rs232-iso/wbe2-i-rs232-iso_back.png"]
]
hotspots: [
  { "position": [-0.0114, 0.00448, -0.0033], "normal": [0, 1, 0], "title": "RS-232 → /dev/ttyMODx", "text": "После включения в настройках порт работает как обычный serial." },
  { "position": [-0.003, 0.00448, -0.008], "normal": [0, 1, 0], "title": "Развязка 1000 В", "text": "Гальванически изолированный порт до 1000 В." },
  { "position": [-0.0125, 0.00495, 0.006], "normal": [0, 1, 0], "title": "Защита ±15 В", "text": "Защита линии от перенапряжения ±15 В." },
  { "position": [0.0058, -0.00395, 0.0052], "normal": [0, -1, 0], "title": "Все ревизии WB 6…8", "text": "Совместим с контроллерами Wiren Board 6…8 всех ревизий." }
]
---
::product
#description
Гальванически изолированный порт RS-232. Устанавливается в разъем на плате контроллера, подходит для Wiren Board 6…8.

#info
## Основные характеристики

::product-section{title="Технические характеристики"}
* защита от перенапряжения на линии: ±15В; 
* гальваническая развязка: 1000 В;
* потребляемая мощность: 0,1 Вт;
::

::product-section{title="Совместимость и настройка"}
Совместим с контроллерами Wiren Board 6...8 всех ревизий.

Настройка выполняется в веб-интерфейсе контроллера: «Настройки → Конфигурационные файлы → Модули расширения и порты». После включения модуля порт становится доступен в Linux как `/dev/ttyMODx` и работает так же, как обычный serial. 
::

:include{path="/catalog/includes/quality_control" withSeparator="true"}
:include{path="/catalog/includes/certificates"}
::
