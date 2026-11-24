---
article: "WB-USB485"
cover: "wb-usb485/cover.png"
catalogCover: "wb-usb485/catalog-cover.png"
images: [
  ["wb-usb485/cover.png"],
  ["wb-usb485/wb-usb485-1.png"],
  ["wb-usb485/wb-usb485-2.png"],
  ["wb-usb485/wb-usb485-3.jpg"],
  ["wb-usb485/wb-usb485-4.jpg"],
  ["wb-usb485/wb-usb485-5.jpg"]
]
documentation: "https://wirenboard.com/wiki/WB-USB485_v.1_Interface_Converter"
meta: "Преобразователь интерфейса USB-RS-485"
keywords: "преобразователь интерфейса, USB-RS485, WB-USB485, USB-RS-485, RS485"
hotspots: [
  { "position": [-0.0355, 0.00555, 0.0035], "normal": [0, 1, 0], "view": "case", "title": "Выход 12 В", "text": "Встроенный источник питания 12 В до 400 мА." },
  { "position": [-0.0355, 0.00555, -0.0034], "normal": [0, 1, 0], "view": "case", "title": "RS-485", "text": "Настройка и прошивка Modbus-устройств Wiren Board и любой протокол на шине RS-485." },
  { "position": [0.032, 0.00369, 0], "normal": [0, 1, 0], "view": "case", "title": "USB без драйверов", "text": "Драйверы не нужны в последних версиях Windows, Linux, MacOS и Android." },
  { "position": [0.011, 0.00147, -0.0083], "normal": [0, 1, 0], "view": "nocase", "title": "Индикаторы Rx и Tx", "text": "Показывают наличие обмена на шине RS-485." },
  { "position": [-0.014, 0.00081, 0.0085], "normal": [0, 1, 0], "view": "nocase", "title": "Питание и перегрузка", "text": "Индикатор питания и перегрузки по току." },
  { "position": [-0.016, 0.00259, 0], "normal": [0, 1, 0], "view": "nocase", "title": "Защита до 30 В", "text": "Защита от короткого замыкания и случайной подачи напряжения до 30 В." }
]
---
::product
#description

Преобразователь интерфейса USB<->RS-485 с источником питания 12 В (400мА) для управления устройствами по шине RS-485 с компьютера, ноутбука, планшета или контроллера на Linux.

WB-USB485 можно использовать для настройки и обновления прошивки Modbus-устройств Wiren Board. [Как работать с Modbus-устройствами](https://wirenboard.com/wiki/Working_with_WB_devices_without_a_controller). Кроме этого, он поддерживает работу с любым протоколом, который использует шину RS-485.

Также с помощью WB-USB485 вы можете настраивать устройства Wiren Board без контроллера, для этого используйте [веб-конфигуратор](https://wirenboard.com/ru/contents/deveditor).

В устройстве есть три индикатора, с помощью которых можно сразу определить перегрузку по току, а также наличие обмена на шине RS-485.

Не требует установки драйверов в последних версиях Windows, Linux, MacOS и Android.

Статья про устройство на Хабре: [Как мы изобрели велосипед: адаптер USB–RS485 с выходом питания 12 В и защитой](https://habr.com/ru/companies/wirenboard/articles/727624/)


#info

## Технические характеристики

::product-section{title="Выходы"}
- RS-485: A/B без гальванической развязки;
- 12 В до 400 мА;
- защита от короткого замыкания и случайной подачи напряжения до 30 В.
::

::product-section{title="Прочее"}
- напряжение питания: 5 В от USB;
- интерфейс: RS-485;
- три индикатора: питание и перегрузка по току, а также Rx и Tx.
::


::
