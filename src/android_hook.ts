"use strict";

// 列出已加载模块
// const modules = Process.enumerateModules();

// 列出模块导出地址
// const exports = Module.enumerateExports(module);

// hexdump
// console.log(hexdump(libc,{
//     offset:0,
//     length:64,
//     header:true,
//     ansi:true
// }))

// so打印堆栈
// console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');

// java层打印堆栈
// console.log(Java.use("android.util.Log").getStackTraceString(Java.use("java.lang.Throwable").$new()));

// hook libc 打开文件操作
/*const module = Process.findModuleByName('libc.so');
if (module) {
    const exports = module.enumerateExports();
    for (const exportInfo of exports) {
        if (exportInfo.name === 'open') {
            try {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {
                        let path = args[0].readUtf8String();
                        if (path.indexOf('/com.baidu.BaiduMap/') !== -1) {
                            console.log(`path: ${path}`);
                            // console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                        }
                    },
                    onLeave: function (retval) {
                        console.log(`retval: ${retval}`);
                    }
                })
            } catch (e) {
                console.log(`error: ${e}`);
            }

            break;
        }
    }
}*/

// hook sqlite3
function hookSqlite3() {
    const module = Process.findModuleByName('libsqlite.so');
    if (module) {
        const funAddr = module.findExportByName('sqlite3_db_filename') as NativePointerValue;
        const func = new NativeFunction(funAddr, 'pointer', ['pointer', 'pointer']);
        const dbName = Memory.allocUtf8String('main');

        const exports = module.enumerateExports();
        for (const exportInfo of exports) {
            if (exportInfo.name.indexOf('sqlite3_open') !== -1) {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {
                        let dbPath = null;

                        if (exportInfo.name.indexOf('sqlite3_open16') !== -1) {
                            dbPath = args[0].readUtf16String();
                        } else {
                            dbPath = args[0].readUtf8String();
                        }

                        if (dbPath) {
                            console.log(`[${module.name}][${exportInfo.name}] db path: ${dbPath}`);
                        }
                    },
                    onLeave: function (retval) {
                        // console.log(`[${module.name}][${exportInfo.name}] retval: ${retval}`);
                    }
                })
            } else if (exportInfo.name.indexOf('sqlite3_prepare') !== -1) {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {

                        const dbPath = func(args[0], dbName).readUtf8String();
                        let sql = null;

                        if (exportInfo.name.indexOf('sqlite3_prepare16') !== -1) {
                            sql = args[1].readUtf16String();
                        } else {
                            sql = args[1].readUtf8String();
                        }

                        console.log(`[${module.name}][${exportInfo.name}] db: ${args[0]} path: ${dbPath} sql: ${sql}`);
                    },
                    onLeave: function (retval) {
                        // console.log(`[${module.name}][${exportInfo.name}] retval: ${retval}`);
                    }
                })
            }
        }
    }
}

function hookWcdb() {
    const module = Process.findModuleByName('libwcdb.so');
    if (module) {
        const funAddr = module.findExportByName('sqlite3_db_filename') as NativePointerValue;
        const func = new NativeFunction(funAddr, 'pointer', ['pointer','pointer']);
        const dbName = Memory.allocUtf8String('main');

        const exports = module.enumerateExports();
        for (const exportInfo of exports) {
            if (exportInfo.name.indexOf('sqlite3_open') !== -1) {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {
                        let dbPath = null;

                        if (exportInfo.name.indexOf('sqlite3_open16') !== -1) {
                            dbPath = args[0].readUtf16String();
                        } else {
                            dbPath = args[0].readUtf8String();
                        }

                        if (dbPath) {
                            console.log(`[${module.name}][${exportInfo.name}] db path: ${dbPath}`);
                        }
                    },
                    onLeave: function (retval) {
                        // console.log(`[${module.name}][${exportInfo.name}] retval: ${retval}`);
                    }
                })
            } else if (exportInfo.name.indexOf('sqlite3_key') !== -1) {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {
                        const data = args[1];
                        const dataSize = args[2].readInt();
                        console.log(hexdump(data, {
                            offset: 0,
                            length: dataSize,
                            header: true,
                            ansi: true
                        }));
                    },
                    onLeave: function (retval) {
                        // console.log(`[${module.name}][${exportInfo.name}] retval: ${retval}`);
                    }
                })
            } else if (exportInfo.name.indexOf('sqlite3_prepare') !== -1) {
                Interceptor.attach(exportInfo.address, {
                    onEnter: function (args) {
                        const dbPath = func(args[0], dbName).readUtf8String();
                        let sql = null;

                        if (exportInfo.name.indexOf('sqlite3_prepare16') !== -1) {
                            sql = args[1].readUtf16String();
                        } else {
                            sql = args[1].readUtf8String();
                        }

                        console.log(`[${module.name}][${exportInfo.name}] db: ${args[0]} path: ${dbPath} sql: ${sql}`);
                    },
                    onLeave: function (retval) {
                        // console.log(`[${module.name}][${exportInfo.name}] retval: ${retval}`);
                    }
                })
            }
        }
    }
}

// sqlite3LockAndPrepare
// Interceptor.attach(module.base.add(0x17850), {
//     onEnter: function (args) {
//         console.log(`[${module.name}][${exportInfo.name}] db: ${args[0]} sql: ${args[1].readUtf8String()}`);
//     },
//     onLeave: function (retval) {
//     }
// });

// sqlite3CodecAttach
// Interceptor.attach(module.base.add(0x1BD1C), {
//     onEnter: function (args) {
//         console.log(`[${module.name}][${exportInfo.name}] db: ${this.context.x0} key: ${this.context.x2.readUtf8String()} keySize: ${this.context.x3}`);
//     },
//     onLeave: function (retval) {
//     }
// });

function inline_hook(libraryName: string) {
    /*const module = Process.findModuleByName(libraryName);
    if (module) {
        console.log(`found module: ${module.name}`);
        Interceptor.attach(module.base.add(0x4762C), {
            onEnter: function (args) {
                console.log(hexdump(args[2], {
                    offset: 0,
                    length: args[3],
                    header: true,
                    ansi: true
                }));
            },
            onLeave: function (retval) {
                return retval;
            }
        });
    }*/

    /*const exports = Module.enumerateExports(libraryName);
    for (const exportInfo of exports) {
        if (exportInfo.name.indexOf('sqlite3_open_v2') !== -1) {
            Interceptor.attach(exportInfo.address, {
                onEnter: function (args) {
                },
                onLeave: function (retval) {
                    return retval;
                }
            })

            break;
        }
    }*/
}

function hook_dlopen(libraryName: string) {
    // 8.0以下所有的so加载都通过dlopen
    /*let dlopen = Module.findExportByName(null, "dlopen");
    Interceptor.attach(dlopen, {
        onEnter: function (args) {
            this.call_hook = false;
            let path = ptr(args[0]).readCString();
            console.log("dlopen: ", path);
            if (libraryName.length > 0 && path.indexOf(libraryName) !== -1) {
                this.call_hook = true;//dlopen函数找到了
            }

        }, onLeave: function (retval) {
            if (this.call_hook) {//dlopen函数找到了就hook so
                inline_hook();
            }
        }
    });*/

    // 高版本Android系统使用android_dlopen_ext
    let android_dlopen_ext = Module.findExportByName(null, "android_dlopen_ext") as NativePointerValue;
    Interceptor.attach(android_dlopen_ext, {
        onEnter: function (args) {
            this.call_hook = false;
            let path = args[0].readCString();
            if (path) {
                console.log("android_dlopen_ext: ", path);
                if (libraryName.length > 0 && path.indexOf(libraryName) !== -1) {
                    this.call_hook = true;
                }
            }

        }, onLeave: function (retval) {
            if (this.call_hook) {
                inline_hook(libraryName);
            }
        }
    });
}

// 新版高德
function hookNewGaode() {
    const module = Process.findModuleByName('libc.so');
    if (module) {
        const exports = module.enumerateExports();
        for (const exportInfo of exports) {
            if (exportInfo.name === 'open') {
                try {
                    Interceptor.attach(exportInfo.address, {
                        onEnter: function (args) {
                            let path = args[0].readUtf8String();
                            if (path && path.endsWith('girf_sync.db')) {
                                console.log(`path: ${path}`);

                                const module = Process.findModuleByName('libamaprsq.so');
                                if (module) {
                                    console.log(`found module: ${module.name}`);

                                    let count = 0;
                                    let addr: NativePointer | null = null;
                                    Interceptor.attach(module.base.add(0xBEF8), {
                                        onEnter: function (args) {
                                            if (count < 1) {
                                                const armContext = this.context as Arm64CpuContext;
                                                addr = armContext.x2;
                                                console.log(hexdump(armContext.x2, {
                                                    offset: 0,
                                                    length: 128,
                                                    header: true,
                                                    ansi: true
                                                }));
                                            }
                                        },
                                        onLeave: function (retval) {
                                            if (count < 1) {
                                                ++count;
                                                if (addr) {
                                                    console.log(hexdump(addr, {
                                                        offset: 0,
                                                        length: 128,
                                                        header: true,
                                                        ansi: true
                                                    }));
                                                }

                                                console.log('====================');
                                            }

                                            return retval;
                                        }
                                    });

                                    let count2 = 0;
                                    Interceptor.attach(module.base.add(0x1C0E4), {
                                        onEnter: function (args) {
                                        },
                                        onLeave: function (retval) {
                                            if (count2 < 1) {
                                                ++count2;
                                                const armContext = this.context as Arm64CpuContext;
                                                console.log(hexdump(armContext.x0, {
                                                    offset: 0,
                                                    length: 128,
                                                    header: true,
                                                    ansi: true
                                                }));

                                                console.log('====================');
                                            }

                                            return retval;
                                        }
                                    });
                                }
                            }
                        },
                        onLeave: function (retval) {
                        }
                    })
                } catch (e) {
                    console.log(`error: ${e}`);
                }

                break;
            }
        }
    }
}

setImmediate(() => {
    try {
        console.log('hello frida!');
        hookWcdb();

        if (Java.available) {
            Java.perform(function () {

                // var targetClass = 'e9.g';
                // var methodName = 'b';
                // var gclass = Java.use(targetClass);
                // gclass[methodName].overload('kotlinx.io.Source', 'java.nio.charset.Charset', 'int', 'int', 'java.lang.Object').implementation = function (arg0, arg1, arg2, arg3, arg4) {
                //     let obj = Java.cast(arg0, Java.use('kotlinx.io.Buffer'));
                //     console.log(obj);
                //
                //     // console.log('\nGDA[Hook b(kotlinx.io.Source,java.nio.charset.Charset,int,int,java.lang.Object)]' + '\n\targ0 = ' + arg0 + '\n\targ1 = ' + arg1 + '\n\targ2 = ' + arg2 + '\n\targ3 = ' + arg3 + '\n\targ4 = ' + arg4);
                //     var i = this[methodName](arg0, arg1, arg2, arg3, arg4);
                //     console.log('\treturn ' + i);
                //     return i;
                // }

                // let Rijndael = Java.use("com.tencent.android.tpush.encrypt.Rijndael");
                // let encryptedStr = Java.use('java.lang.String').$new("bsk5O");
                //
                // let decryptedStr = Rijndael.decrypt(encryptedStr);
                // console.log("decryptedStr: ", decryptedStr);
                //
                // let e = Java.use("com.tencent.android.tpush.common.e");
                // let targetMethod = e["a"].overload('java.lang.String');
                // console.log("targetMethod: ", targetMethod);
                //
                // let objRef = targetMethod.call(Rijndael, decryptedStr);
                // console.log("objRef: ", objRef);
                // let message = Java.cast(objRef, Java.use('com.tencent.android.tpush.data.MessageId'));
                // console.log(message);

                // Rijndael["decrypt"].implementation = function (str) {
                //     console.log(`Rijndael.decrypt is called: str=${str}`);
                //     let result = this["decrypt"](str);
                //     console.log(`Rijndael.decrypt result=${result}`);
                //     return result;
                // };

                // Rijndael["encrypt"].implementation = function (str) {
                //     console.log(`Rijndael.encrypt is called: str=${str}`);
                //     let result = this["encrypt"](str);
                //     console.log(`Rijndael.encrypt result=${result}`);
                //     console.log(Java.use("android.util.Log").getStackTraceString(Java.use("java.lang.Throwable").$new()));
                //     return result;
                // };
            })
        }
    } catch (e) {
        console.log(`error: ${e}`);
    }
});