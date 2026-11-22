---
article: "WB8.5-ALL"
cover: "wiren-board-8/cover.png"
catalogCover: "wiren-board-8/catalog-cover.png"
images: [
  ["wiren-board-8/cover.png"],
  ["wiren-board-8/wiren-board-8-12.png"],
  ["wiren-board-8/wiren-board-8-13.png"],
  ["wiren-board-8/wiren-board-8-14.png"],
  ["wiren-board-8/wiren-board-8-15.png"]
]
documentation: "https://wirenboard.com/wiki/Wiren_Board_8.5"
meta: "Powerful universal freely PLC in industrial design"
keywords: "controller for automation, wiren board, dispatching, PLC on Linux, PLC"
hotspots: [
  { "position": [-0.08676, 0.03174, 0.09602], "view": "case", "title": "Power 9–48 V", "text": "The supply voltage range from 9 to 48 volts helps integrate the controller into an existing automation panel." },
  { "position": [-0.08609, 0.0268, 0.08139], "view": "case", "title": "2 × Ethernet", "text": "2 × Ethernet 10/100." },
  { "position": [-0.08588, 0.03145, 0.04324], "view": "case", "title": "Mod Out 1", "text": "All four slots for MOD1…MOD4 modules have terminal block outputs and allow the installation of WBE2 and WBE2R expansion modules." },
  { "position": [-0.08588, 0.03145, 0.03165], "view": "case", "title": "Mod Out 2", "text": "All four slots for MOD1…MOD4 modules have terminal block outputs and allow the installation of WBE2 and WBE2R expansion modules." },
  { "position": [-0.08588, 0.03145, 0.02023], "view": "case", "title": "Mod Out 3", "text": "All four slots for MOD1…MOD4 modules have terminal block outputs and allow the installation of WBE2 and WBE2R expansion modules." },
  { "position": [-0.08588, 0.03145, 0.00864], "view": "case", "title": "Mod Out 4", "text": "All four slots for MOD1…MOD4 modules have terminal block outputs and allow the installation of WBE2 and WBE2R expansion modules." },
  { "position": [-0.06154, 0.05786, 0.09342], "view": "case", "title": "Status LED", "text": "" },
  { "position": [-0.04976, 0.05786, 0.09746], "view": "case", "title": "1 × MicroSD", "text": "MicroSD slot, up to 60 MB/s." },
  { "position": [-0.03578, 0.05786, 0.09629], "view": "case", "title": "4G modem (2 × SIM)", "text": "4G (LTE) modem for two SIM cards in nano SIM format, as an extension module." },
  { "position": [-0.01243, 0.03292, 0.06435], "view": "case", "title": "4 × AI/DI/DO", "text": "4 × digital/analog open collector inputs/outputs." },
  { "position": [-0.01089, 0.01935, 0.08014], "view": "case", "title": "Wi-Fi/BLE", "text": "Wi-Fi 802.11n (AP, client), two bands 2.4 and 5 GHz. Bluetooth 4.2 + BLE." },
  { "position": [-0.01171, 0.01982, 0.08717], "view": "case", "title": "USB-C: Debug console + network", "text": "The Debug Console and Debug Network functions are combined in a single USB-C connector." },
  { "position": [-0.0104, 0.02492, 0.09847], "view": "case", "title": "USB Host", "text": "1 × USB Host." },
  { "position": [-0.01243, 0.03292, 0.04512], "view": "case", "title": "5V out", "text": "" },
  { "position": [-0.01243, 0.03292, 0.03834], "view": "case", "title": "1-Wire", "text": "2 × 1-Wire/digital inputs." },
  { "position": [-0.01243, 0.03292, 0.03047], "view": "case", "title": "V out", "text": "" },
  { "position": [-0.0123, 0.03176, 0.02248], "view": "case", "title": "2 × RS-485", "text": "2 × RS-485." },
  { "position": [-0.04816, 0.01658, 0.0003], "normal": [0, 0, -1], "view": "case", "title": "I/O module connector", "text": "" }
]
---
::product
#description

Wiren Board 8 is a universal modular controller for automation, powered by the company’s own open-source Linux-based software.

Wiren Board PLC are used in the tasks of monitoring server and climate equipment, dispatching and collecting data from metering devices, as the basis for "smart home" and industrial automation.

In Wiren Board 8.5, all four slots for MOD1...MOD4 modules have terminal block outputs and allow the installation of WBE2 and WBE2R expansion modules, the Debug Console and Debug Network functions are combined in a single USB-C connector, and the built-in heating of the processor board allows the controller to start and operate at temperatures from -40°C.


#info

## Key Features

::product-section{title="Hardware and software"}
:photo{
  src="wiren-board-8/wiren-board-8-1.png"
  width="500px"
  float="right"
}

Any configuration includes an industrial 4-core 64-bit ARM Cortex A53 processor with a frequency of 1.5 GHz, but the available RAM and permanent memory depend on the version:

- 4 GB LPDDR4 RAM and 64 GB eMMC;
- 2 GB LPDDR4 RAM and 16 GB eMMC.

The controller uses the open operating system Debian Linux 11, kernel 6.8, which provides ample opportunities to install third-party software. There is also a hardware-protected key store that can be used to authorize the controller in your services or to bind software licenses.

The built-in software is free, open and allows you to configure the controller and devices connected to it, write automation scripts, store and view the measurement archive.
::

::product-section{title="Interfaces and Communications"}
:photo{
  src="wiren-board-8/wiren-board-8-2.png"
  width="500px"
  float="right"
}

In the basic configuration of the controller:

- 1 × MicroSD slot, up to 60 MB/s
- 2 × Ethernet 10/100
- 1 x USB Host
- Wi-Fi 802.11n (AP, client), two bands 2.4 and 5 GHz
- Bluetooth 4.2 + BLE
- 2 × RS-485
- 2 × 1-Wire/digital inputs
- 4 × digital/analog open collector inputs/outputs

Additionally, using extension modules:

- 4G (LTE) modem for two SIM cards in nano SIM format
- Z-Wave and Zigbee
- PoE 802.3af, 802.3at or Passive PoE
- HDMI
- CAN (in development, if needed, write to us)
::

::product-section{title="Supported protocols"}
:photo{
  src="wiren-board-8/wiren-board-8-3.png"
  width="500px"
  float="right"
}

The controller supports a wide range of protocols and devices:

- Modbus RTU – relays, dimmers, I/O modules;
- Somfy, WINDECO, DOOYA, AKKO – electric curtains;
- IEC 61107, DLMS/COSEM – electricity meters;
- 1-Wire – temperature sensors like DS18B20;
- Wi-Fi, Bluetooth – sensors, gateways, and devices;
- Modbus TCP, MQTT, OPC UA, SNMP, Zabbix API – data exchange with other controllers, servers, and SCADA systems;
- IEC 60870-5-104 – protocol used in power systems and industrial SCADA integration;
- Danfoss, Carel, Eliwell – refrigeration controllers such as Danfoss EKC 202B/D, ERC 21x, and Carel BASIC/EASY;
- KNX – integration with existing KNX systems (with add-on modules);
- OpenTherm and eBUS – electric and gas boilers (with add-on modules);
- Z-Wave, Zigbee, DALI – sensors, actuators, and lighting devices (with add-on modules);
::

::product-section{title="Fast Modbus support"}
:photo{
  src="wiren-board-8/wiren-board-8-4.png"
  width="500px"
  float="right"
}

All Wiren Board devices, in addition to the standard Modbus RTU, can work with its extension [Fast Modbus](https://wirenboard.com/wiki/Fast_Modbus/en) ⚡, which adds new features:

- instant polling of input states and measured values via events;
- quick search for devices connected to the controller;
- resolving address collisions on the bus.

For the user, the additional features are enabled seamlessly: if the device supports the extension, the controller driver will work with it via Fast Modbus; if the device knows nothing about the extension, it will work via standard Modbus RTU.
::

::product-section{title="Wiren Board Cloud"}
:photo{
  src="wiren-board-8/wiren-board-8-cloud.png"
  width="500px"
  float="right"
}

All Wiren Board controllers are fully autonomous and do not depend on internet access. However, you can connect them to the Wiren Board Cloud remote administration service and gain:

- Remote access to the web interface and SSH from a computer or phone via a regular browser.
- Data archive in Grafana — create your own dashboards with charts, indicators and analytics.
- A unified list of controllers with current statuses, serial numbers, software versions, etc. — useful for inventory.
- Multi-user access and grouping by groups and organizations — useful for companies servicing controllers of different organizations.

In addition to the public version of Wiren Board Cloud, **there is an on-premise version for installation on the customer's server**.

[Full feature description](https://wirenboard.com/en/contents/cloud/).
::

::product-section{title="Features"}
:photo{
  src="wiren-board-8/wiren-board-8-5.jpg"
  width="500px"
  float="right"
}

The controller can operate at air temperatures from -40 to +75 °C. It is often used in unheated outdoor panels.

Port overvoltage protection and a watchdog timer allow the controller to be used for solutions that require reliable operation.

The DIN rail housing and supply voltage range from 9 to 48 volts will help you integrate the controller into an existing automation panel or easily assemble a new one.

The open platform makes it possible to install third-party software or develop your own.

A wide range of external modules will help you build a fault-tolerant automation system for any task, and support for various data transfer protocols will help you integrate the controller into an existing one.
::

<br>

:include{path="/catalog/includes/quality_control"}


## Web Interface

::product-section{title="Quickly search for devices on the bus"}
:photo{
  src="wiren-board-8/wiren-board-8-6.png"
  width="500px"
  float="right"
}

Thanks to the support of [Fast Modbus](https://wirenboard.com/wiki/Fast_Modbus/en)⚡ in devices of Wiren Board and partners, you can instantly find all devices on the bus and add them to the configuration in one click drivers.

In the future we plan to add the ability to automatically resolve address collisions on bus and set the required connection settings.

Devices with regular Modbus and other protocols can be added to the configuration manually using templates with register descriptions. The standard driver package includes more than 150 templates and their number continues to grow.
::

::product-section{title="Text dashboards"}
:photo{
  src="wiren-board-8/wiren-board-8-7.png"
  width="500px"
  float="right"
}

The main element of the text information panel is a widget. The widget allows you to display information from different sources in one place.

The text dashboard can adapt to the small screen of a mobile device.
::

::product-section{title="Graphic dashboards"}
:photo{
  src="wiren-board-8/wiren-board-8-8.png"
  width="500px"
  float="right"
}

You can create interactive graphic dashboards based on SVG drawings.

You can output information to text elements of SVG-picture, change the visibility and design of elements. You can also customize the reaction to user action: turn on the light, turn off the alarm, etc.

To set up a graphical dashboard, the controller's web interface has a visual editor.
::

::product-section{title="Data archive"}
:photo{
  src="wiren-board-8/wiren-board-8-9.png"
  width="500px"
  float="right"
}

All data received by the controller are saved in an archive, the size of which can be configured.

You can build graphs of historical data for several channels at the same time. You can interact with graphs: change the scale, make cursor measurements, etc.

Data from the archive can be uploaded to CSV for analysis in third-party software.
::

::product-section{title="Automation scripts"}
:photo{
  src="wiren-board-8/wiren-board-8-10.png"
  width="500px"
  float="right"
}

The Wiren Board controller firmware contains a flexible scripting tool in Javascript-like language - WB-Rules.

Using scripts, you can automate any action: control lighting, heating or a technological process.

Scripts can be created and edited directly in the web interface, debugging is available in the console.
::

::product-section{title="Scenarios"}
:photo{
  src="wiren-board-8/wiren-board-8-11.png"
  width="500px"
  float="right"
}

A visual tool in the web interface that allows for easy configuration of system behavior without writing code.

Scenarios are suitable for quickly solving standard tasks.
::


::
