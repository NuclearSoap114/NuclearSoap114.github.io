---
public: true
title: "Qt 一个信号连了两个槽，怎么只断开一个？"
series: "Qt"
subject: "Qt"
section: "信号与事件"
slug: "code/disconnect"
order: 329
---

点一下“报名”，标签改成“已报名”，日志里也多一行“收到报名”。现在只想记日志，能单独关掉更新标签这一步吗？

一个信号可连多个槽。把改标签的那次 `connect()` 的返回值存进 `link`，点击前调用 `QObject::disconnect(link)` 就行。

在 Qt 6 Widgets 工程里跑这段 `main.cpp`。用 [`button.click()`](https://doc.qt.io/qt-6/qabstractbutton.html#click) 代替手点，不用弹出窗口。

```cpp
#include <QApplication>
#include <QDebug>
#include <QLabel>
#include <QPlainTextEdit>
#include <QPushButton>

int main(int argc, char *argv[]) {
    QApplication app(argc, argv);
    QPushButton button("报名");
    QLabel label("未报名");
    QPlainTextEdit log;

    auto link = QObject::connect(
        &button, &QPushButton::clicked, &label, [&label] {
            label.setText("已报名");
        });
    QObject::connect(&button, &QPushButton::clicked, &log, [&log] {
        log.appendPlainText("收到报名");
    });

    QObject::disconnect(link);
    button.click();
    qInfo().noquote() << label.text() << log.toPlainText();
}
```

三个控件在同一线程，用的是[默认连接](https://doc.qt.io/qt-6/signalsandslots.html)。`button.click()` 返回时，日志已经写好了。

最后一行是 `未报名 收到报名`。把 `disconnect` 那行注释掉，再跑一次，输出就变成 `已报名 收到报名`。

第二次 `connect()` 的返回值根本没存，为什么日志还能写进去？

`link` 这样的返回值叫[连接句柄](https://doc.qt.io/qt-6/qmetaobject-connection.html)。丢掉句柄，连接还在。把 `QObject::disconnect(link);` 换成 `link = {};` 试试，标签照样会变成“已报名”。
