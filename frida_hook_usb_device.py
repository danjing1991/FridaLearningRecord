import argparse
import base64
import json
import os
import signal
import subprocess
import sys
import time
import traceback

import frida

class FridaPythonWrapper(object):
    log_file = None

    def __init__(self):
        self.app_id = None
        self.app_type = 0

    @staticmethod
    def on_message(message, data):
        """Callback for errors and messages sent from Frida-injected JavaScript.
        Logs captured packet data received from JavaScript to the console and/or a
        pcap file. See https://www.frida.re/docs/messages/ for more detail on
        Frida's messages.
        Args:
          message: A dictionary containing the message "type" and other fields
              dependent on message type.
          data: The string of captured decrypted data.
        """

        if message["type"] == "error":
            print(message['stack'])
            return

        try:
            print(message['payload'])
        except Exception as e:
            print(str(e))

    def start_hook(self, app_id, app_type):
        self.app_id = app_id
        if app_type == 0 or app_type == 1:
            self.app_type = app_type

        # FridaPythonWrapper.log_file = open('hook.log', 'wb', 0)

        try:
            try:
                device = frida.get_usb_device()
            except Exception as e:
                if str(e).find('device not found') != -1:
                    device = frida.get_remote_device()
                else:
                    print(str(e))
                    exit()

            if device is None:
                exit()

            pid = device.spawn([self.app_id])
            time.sleep(1)
            session = device.attach(pid)

            # Android设备支持切换为V8引擎,,
            # session.enable_jit()

            cur_dir = os.path.dirname(__file__)

            if self.app_type == 1:
                src_filepath = os.path.join(cur_dir, 'src\\ios_hook.ts')
                dst_filepath = os.path.join(cur_dir, 'out\\ios_hook.js')
            else:
                src_filepath = os.path.join(cur_dir, 'src\\android_hook.ts')
                dst_filepath = os.path.join(cur_dir, 'out\\android_hook.js')

            subprocess.run(rf'"{cur_dir}\node_modules\.bin\frida-compile.cmd" "{src_filepath}" -o "{dst_filepath}"')

            time.sleep(1)

            with open(dst_filepath, encoding="utf-8") as f:
                _FRIDA_SCRIPT = f.read()
            script = session.create_script(_FRIDA_SCRIPT)
            script.on("message", self.on_message)
            script.load()

            device.resume(pid)

        except Exception as e:
            print(str(e))
            exit()

        print("Press Ctrl+C to stop logging.")

        def stop_log(signum, frame):
            print('You have stopped logging.')
            session.detach()

            if FridaPythonWrapper.log_file:
                FridaPythonWrapper.log_file.flush()
                FridaPythonWrapper.log_file.close()
            exit()

        signal.signal(signal.SIGINT, stop_log)
        signal.signal(signal.SIGTERM, stop_log)
        sys.stdin.read()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--app_id', required=True, help='app id, e.g. com.xiaomi.smarthome')
    parser.add_argument('--app_type', required=False, help='app type, e.g. default 0 is android app, 1 is ios app')
    args = parser.parse_args()

    frida_python_wrapper = FridaPythonWrapper()
    app_type = 0
    if args.app_type is not None:
        app_type = int(args.app_type)
    frida_python_wrapper.start_hook(args.app_id, app_type)

