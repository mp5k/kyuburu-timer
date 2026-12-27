// もとは bsTimer (https://github.com/gnuyen/bstimer-ios, MIT License, Copyright (c) 2026 gnuyen)。許諾文は LICENSE-bsTimer。
// 変えたところ: 名前、画面を消さない仕組み。csTimer だけの処理は外した。
(function () {
	'use strict';

	var handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.kyuburuBLE;
	if (!handler) {
		return;
	}

	var SUFFIX = '-0000-1000-8000-00805f9b34fb';

	function canon(u) {
		if (typeof u === 'number') {
			var hex = (u >>> 0).toString(16);
			while (hex.length < 8) {
				hex = '0' + hex;
			}
			return (hex + SUFFIX).toLowerCase();
		}
		var s = String(u).toLowerCase();
		if (/^[0-9a-f]{4}$/.test(s)) {
			return ('0000' + s + SUFFIX).toLowerCase();
		}
		if (/^[0-9a-f]{8}$/.test(s)) {
			return (s + SUFFIX).toLowerCase();
		}
		if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) {
			return s;
		}
		throw new TypeError('Invalid Service name: ' + JSON.stringify(String(u)) + '. It must be a valid UUID.');
	}

	function toBase64(bufferSource) {
		var bytes;
		if (bufferSource instanceof DataView) {
			bytes = new Uint8Array(bufferSource.buffer, bufferSource.byteOffset, bufferSource.byteLength);
		} else if (bufferSource instanceof ArrayBuffer) {
			bytes = new Uint8Array(bufferSource);
		} else {
			bytes = new Uint8Array(bufferSource.buffer, bufferSource.byteOffset, bufferSource.byteLength);
		}
		var bin = '';
		for (var i = 0; i < bytes.length; i++) {
			bin += String.fromCharCode(bytes[i]);
		}
		return btoa(bin);
	}

	function toDataView(b64) {
		var bin = atob(b64);
		var buf = new ArrayBuffer(bin.length);
		var view = new Uint8Array(buf);
		for (var i = 0; i < bin.length; i++) {
			view[i] = bin.charCodeAt(i);
		}
		return new DataView(buf);
	}

	function call(op, args) {
		var msg = { op: op };
		if (args) {
			for (var k in args) {
				if (Object.prototype.hasOwnProperty.call(args, k) && args[k] !== undefined) {
					msg[k] = args[k];
				}
			}
		}
		return Promise.resolve(handler.postMessage(msg)).then(function (result) {
			return result;
		}, function (reason) {
			// WebKit rejects with an Error whose message is the native error string
			if (reason && typeof reason !== 'string' && typeof reason.message === 'string') {
				reason = reason.message;
			}
			if (typeof reason === 'string') {
				var m = reason.match(/^(\w+): (.*)$/s);
				if (m) {
					throw new DOMException(m[2], m[1]);
				}
			}
			throw new DOMException(String(reason), 'NetworkError');
		});
	}

	var deviceRegistry = new Map();
	var serviceCache = new Map();
	var characteristicCache = new Map();

	function getDevice(id) {
		return deviceRegistry.get(id);
	}

	function registerDevice(id, name) {
		var device = deviceRegistry.get(id);
		if (!device) {
			device = new BluetoothDevice(id);
			deviceRegistry.set(id, device);
		}
		if (name !== undefined) {
			device.name = name;
		}
		return device;
	}

	function getService(device, uuid) {
		var key = device.id + '|' + uuid;
		var service = serviceCache.get(key);
		if (!service) {
			service = new BluetoothRemoteGATTService(device, uuid);
			serviceCache.set(key, service);
		}
		return service;
	}

	function getCharacteristic(device, serviceUuid, charUuid, properties) {
		var key = device.id + '|' + serviceUuid + '|' + charUuid;
		var chr = characteristicCache.get(key);
		if (!chr) {
			var service = getService(device, serviceUuid);
			chr = new BluetoothRemoteGATTCharacteristic(service, charUuid);
			characteristicCache.set(key, chr);
		}
		if (properties) {
			chr.properties = properties;
		}
		return chr;
	}

	class BluetoothDevice extends EventTarget {
		constructor(id) {
			super();
			this.id = id;
			this.name = null;
			this.watchingAdvertisements = false;
			this.gatt = new BluetoothRemoteGATTServer(this);
		}
	}
	BluetoothDevice.prototype.watchAdvertisements = function (options) {
		var self = this;
		options = options || {};
		if (options.signal) {
			options.signal.addEventListener('abort', function () {
				self.unwatchAdvertisements();
			}, { once: true });
		}
		self.watchingAdvertisements = true;
		return call('watchAdvertisements', { deviceId: self.id });
	};
	BluetoothDevice.prototype.unwatchAdvertisements = function () {
		var self = this;
		self.watchingAdvertisements = false;
		call('unwatchAdvertisements', { deviceId: self.id }).catch(function () {});
	};

	function BluetoothRemoteGATTServer(device) {
		var self = this;
		self.device = device;
		self.connected = false;
	}
	BluetoothRemoteGATTServer.prototype.connect = function () {
		var self = this;
		return call('connect', { deviceId: self.device.id }).then(function () {
			self.connected = true;
			return self;
		});
	};
	BluetoothRemoteGATTServer.prototype.disconnect = function () {
		var self = this;
		self.connected = false;
		call('disconnect', { deviceId: self.device.id }).catch(function () {});
	};
	BluetoothRemoteGATTServer.prototype.getPrimaryService = function (uuid) {
		var self = this;
		var service;
		try {
			service = canon(uuid);
		} catch (err) {
			return Promise.reject(err);
		}
		return call('getPrimaryServices', { deviceId: self.device.id, service: service }).then(function (uuids) {
			return getService(self.device, uuids[0]);
		});
	};
	BluetoothRemoteGATTServer.prototype.getPrimaryServices = function (uuid) {
		var self = this;
		var args = { deviceId: self.device.id };
		if (uuid !== undefined) {
			try {
				args.service = canon(uuid);
			} catch (err) {
				return Promise.reject(err);
			}
		}
		return call('getPrimaryServices', args).then(function (uuids) {
			return uuids.map(function (u) {
				return getService(self.device, u);
			});
		});
	};

	function BluetoothRemoteGATTService(device, uuid) {
		var self = this;
		self.device = device;
		self.uuid = uuid;
		self.isPrimary = true;
	}
	BluetoothRemoteGATTService.prototype.getCharacteristic = function (uuid) {
		var self = this;
		var characteristic;
		try {
			characteristic = canon(uuid);
		} catch (err) {
			return Promise.reject(err);
		}
		return call('getCharacteristics', {
			deviceId: self.device.id,
			service: self.uuid,
			characteristic: characteristic,
		}).then(function (list) {
			return getCharacteristic(self.device, self.uuid, list[0].uuid, list[0].properties);
		});
	};
	BluetoothRemoteGATTService.prototype.getCharacteristics = function (uuid) {
		var self = this;
		var args = { deviceId: self.device.id, service: self.uuid };
		if (uuid !== undefined) {
			try {
				args.characteristic = canon(uuid);
			} catch (err) {
				return Promise.reject(err);
			}
		}
		return call('getCharacteristics', args).then(function (list) {
			return list.map(function (item) {
				return getCharacteristic(self.device, self.uuid, item.uuid, item.properties);
			});
		});
	};

	class BluetoothRemoteGATTCharacteristic extends EventTarget {
		constructor(service, uuid) {
			super();
			this.service = service;
			this.uuid = uuid;
			this.properties = {};
			this.value = null;
		}
	}
	BluetoothRemoteGATTCharacteristic.prototype.readValue = function () {
		var self = this;
		return call('readValue', {
			deviceId: self.service.device.id,
			service: self.service.uuid,
			characteristic: self.uuid,
		}).then(function (result) {
			self.value = toDataView(result);
			return self.value;
		});
	};
	BluetoothRemoteGATTCharacteristic.prototype.writeValue = function (v) {
		return this._write(v, 'auto');
	};
	BluetoothRemoteGATTCharacteristic.prototype.writeValueWithResponse = function (v) {
		return this._write(v, 'withResponse');
	};
	BluetoothRemoteGATTCharacteristic.prototype.writeValueWithoutResponse = function (v) {
		return this._write(v, 'withoutResponse');
	};
	BluetoothRemoteGATTCharacteristic.prototype._write = function (v, mode) {
		var self = this;
		return call('writeValue', {
			deviceId: self.service.device.id,
			service: self.service.uuid,
			characteristic: self.uuid,
			value: toBase64(v),
			mode: mode,
		});
	};
	BluetoothRemoteGATTCharacteristic.prototype.startNotifications = function () {
		var self = this;
		return call('startNotifications', {
			deviceId: self.service.device.id,
			service: self.service.uuid,
			characteristic: self.uuid,
		}).then(function () {
			return self;
		});
	};
	BluetoothRemoteGATTCharacteristic.prototype.stopNotifications = function () {
		var self = this;
		return call('stopNotifications', {
			deviceId: self.service.device.id,
			service: self.service.uuid,
			characteristic: self.uuid,
		}).then(function () {
			return self;
		});
	};

	function dispatch(evt) {
		var device = getDevice(evt.deviceId);
		if (!device) {
			return;
		}
		try {
			if (evt.type === 'value') {
				var key = evt.deviceId + '|' + canon(evt.service) + '|' + canon(evt.characteristic);
				var chr = characteristicCache.get(key);
				if (!chr) {
					return;
				}
				chr.value = toDataView(evt.value);
				chr.dispatchEvent(new Event('characteristicvaluechanged'));
			} else if (evt.type === 'disconnected') {
				device.gatt.connected = false;
				device.dispatchEvent(new Event('gattserverdisconnected'));
			} else if (evt.type === 'advertisement') {
				var manufacturerData = new Map();
				var md = evt.manufacturerData || {};
				for (var mk in md) {
					if (Object.prototype.hasOwnProperty.call(md, mk)) {
						manufacturerData.set(Number(mk), toDataView(md[mk]));
					}
				}
				var serviceData = new Map();
				var sd = evt.serviceData || {};
				for (var sk in sd) {
					if (Object.prototype.hasOwnProperty.call(sd, sk)) {
						serviceData.set(canon(sk), toDataView(sd[sk]));
					}
				}
				var e = new Event('advertisementreceived');
				Object.defineProperty(e, 'device', { value: device, enumerable: true });
				Object.defineProperty(e, 'name', { value: evt.name, enumerable: true });
				Object.defineProperty(e, 'rssi', { value: evt.rssi, enumerable: true });
				Object.defineProperty(e, 'manufacturerData', { value: manufacturerData, enumerable: true });
				Object.defineProperty(e, 'serviceData', { value: serviceData, enumerable: true });
				device.dispatchEvent(e);
			}
		} catch (err) {
			console.error('kyuburu BLE dispatch error', err);
		}
	}

	var bluetooth = {
		getAvailability: function () {
			return call('getAvailability');
		},
		requestDevice: function (options) {
			options = options || {};
			var filters;
			try {
				filters = (options.filters || []).map(function (f) {
					var out = {};
					if (f.name !== undefined) {
						out.name = f.name;
					}
					if (f.namePrefix !== undefined) {
						out.namePrefix = f.namePrefix;
					}
					if (f.services !== undefined) {
						out.services = f.services.map(canon);
					}
					return out;
				});
			} catch (err) {
				return Promise.reject(err);
			}
			return call('requestDevice', {
				filters: filters,
				acceptAllDevices: !!options.acceptAllDevices,
			}).then(function (result) {
				return registerDevice(result.deviceId, result.name);
			});
		},
	};

	Object.defineProperty(window.navigator, 'bluetooth', {
		value: bluetooth,
		configurable: true,
		enumerable: true,
	});

	// Chrome と同じく、使える機能をページが調べられるようにする
	window.BluetoothDevice = BluetoothDevice;

	window.__kyuburuBLE = {
		dispatch: dispatch,
	};

	// WKWebView には画面を消さない機能 (Screen Wake Lock) がないことがあるので、アプリの側で同じことをする
	var locks = 0;
	function keepAwake() {
		call('setKeepAwake', { on: locks > 0 }).catch(function () {});
	}
	Object.defineProperty(window.navigator, 'wakeLock', {
		value: {
			request: function () {
				var sentinel = new EventTarget();
				sentinel.type = 'screen';
				sentinel.released = false;
				sentinel.release = function () {
					if (!sentinel.released) {
						sentinel.released = true;
						locks--;
						keepAwake();
						sentinel.dispatchEvent(new Event('release'));
					}
					return Promise.resolve();
				};
				locks++;
				keepAwake();
				return Promise.resolve(sentinel);
			},
		},
		configurable: true,
		enumerable: true,
	});

	// キューブを回している間は画面に触らないので、そのままだと画面が消える。回した手が届いたら、消えるまでの時間を数え直す
	var lastTurn = -Infinity;
	window.addEventListener('kyuburu:turn', function () {
		var now = Date.now();
		if (now - lastTurn >= 5000) {
			lastTurn = now;
			call('userActivity', {}).catch(function () {});
		}
	});

	// パスキーは、アプリとサイトを結ぶ登録 (Associated Domains) をしていないので動かない。押せるのに失敗するボタンを出さない。
	// 記録の引き継ぎは、引き継ぎコードでできる
	try {
		Object.defineProperty(window, 'PublicKeyCredential', { value: undefined, configurable: true });
	} catch (err) {
		console.error('passkey', err);
	}
})();
