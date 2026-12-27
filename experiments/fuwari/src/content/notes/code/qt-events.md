---
public: true
title: "先 postEvent，为什么 sendEvent 先到？"
series: "Qt"
subject: "Qt"
section: "信号与事件"
slug: "code/qt-events"
order: 330
---

先 `postEvent`，再 `sendEvent`。两次都在主线程给同一个对象发 `QEvent::User`，接收方按收到的顺序编号。怎么分清哪次先到？

在两次调用后各加一行输出，看看“收到 1”夹在哪两行之间。

```cpp
#include <QCoreApplication>
#include <QDebug>
#include <QEvent>

class Inbox : public QObject {
    int count = 0;

    bool event(QEvent *e) override {
        if (e->type() != QEvent::User)
            return QObject::event(e);

        ++count;
        qInfo() << "收到" << count;
        if (count == 2)
            QCoreApplication::quit();
        return true;
    }
};

int main(int argc, char *argv[]) {
    QCoreApplication app(argc, argv);
    Inbox box;

    QCoreApplication::postEvent(&box, new QEvent(QEvent::User));
    qInfo() << "postEvent 已返回";

    QEvent now(QEvent::User);
    QCoreApplication::sendEvent(&box, &now);
    qInfo() << "sendEvent 已返回";

    return app.exec();
}
```

在 Qt 6 控制台工程里跑，收到两次后程序就退出。

```text
postEvent 已返回
收到 1
sendEvent 已返回
收到 2
```

第一条来自后写的 [`sendEvent`](https://doc.qt.io/qt-6/qcoreapplication.html#sendEvent)。它把事件直接交给 `box`，等 `event()` 处理完才返回。这里用局部变量 `now` 就够了。

先调用的 [`postEvent`](https://doc.qt.io/qt-6/qcoreapplication.html#postEvent) 只负责排队。Qt 接管了 `new` 出来的事件，之后会释放它。即使局部变量能活到 `app.exec()` 返回，也不能把它的地址传给 `postEvent`。

试着把最后一行 `return app.exec();` 换成 `return 0;`。这次少了“收到 2”。程序刚把第一条处理完就退出了，排队的那条还没等到事件循环启动。
