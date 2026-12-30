---
title: Getting Started with Flink
---

# Getting Started with Apache Auron for Apache Flink

Apache Auron can run parts of an Apache Flink SQL streaming job natively. It replaces supported Calc operators (projections and filters) and provides a native Kafka source.

Flink support is at an early stage. Auron currently supports **Flink 1.18 in streaming mode**. Aggregations, joins, and batch jobs run on Flink as usual.

## Build from source

Install Rust and a JDK as described in [Getting Started](./getting-started.md), then build with `--flinkver`:

```shell
./auron-build.sh --release --sparkver 3.5 --scalaver 2.12 --flinkver 1.18
```

The script always requires `--sparkver` and `--scalaver`, even if you only use Flink. Use Scala 2.12, which is the Scala version of Flink's planner.

The JAR to deploy is `auron-flink-extension/auron-flink-assembly/target/auron-flink-assembly-<version>.jar`.

Two things to check before you build:

- **JDK version:** build with the same JDK version that runs Flink, or an older one. A JAR built with JDK 17 does not load on Flink running on JDK 11.
- **Platform:** the JAR contains a native library for the platform it was built on. Build on the same operating system and CPU architecture as your Flink cluster.

## Deploy

Apply these steps to every Flink node and to the client that submits SQL.

1. Remove Flink's planner loader from `$FLINK_HOME/lib`. The Auron JAR already contains the Flink planner, with Auron's changes.

```shell
mv $FLINK_HOME/lib/flink-table-planner-loader-1.18.1.jar /path/to/backup/
```

2. Add the Auron JAR.

```shell
cp auron-flink-assembly-<version>.jar $FLINK_HOME/lib/
```

3. Make the Hadoop client classes available, even if your job does not use Hadoop. The native library loads them at startup, and the TaskManager process exits if they are missing. If Hadoop is installed, set `HADOOP_CLASSPATH`:

```shell
export HADOOP_CLASSPATH=$(hadoop classpath)
```

Otherwise, add `hadoop-client-api` and `hadoop-client-runtime` to `$FLINK_HOME/lib`.

4. Restart the cluster and the SQL client.

To go back to standard Flink, remove the Auron JAR, restore the planner loader, and restart.

## Check that Auron is active

Run a query with a projection or filter:

```sql
CREATE TABLE numbers (a INT) WITH (
  'connector' = 'datagen',
  'number-of-rows' = '4',
  'fields.a.kind' = 'sequence',
  'fields.a.start' = '1',
  'fields.a.end' = '4'
);

SELECT a + 1 AS b FROM numbers WHERE a > 1;
```

Then look for these lines in the logs:

| Log | Line | Meaning |
| --- | --- | --- |
| SQL client, or the process that plans the job | `Auron StreamExecCalc shadow active` | Auron's planner is in use. |
| TaskManager | `Start executing native plan` | An operator is running natively. |

If the first line is missing, check that the planner loader JAR was removed.

## What runs natively

### Calc operators

A Calc runs natively only if **every** expression in its projection and filter is supported. Otherwise the whole Calc runs on Flink, and the rest of the job is not affected.

| Category | Supported |
| --- | --- |
| Arithmetic | `+`, `-`, `*`, `/`, `%` |
| Comparison | `=`, `<>`, `>`, `>=`, `<`, `<=` on numbers; `=` and `<>` on strings |
| Logic | `AND`, `OR`, `NOT`, `IS NULL`, `IS NOT NULL`, `CASE WHEN` |
| Strings | `LIKE` and `NOT LIKE`, without `ESCAPE` |
| Conversion | `CAST` and `TRY_CAST` between numbers, from numbers to strings, from strings to numbers, from booleans to strings, and from strings to booleans |
| Time | `UNIX_TIMESTAMP()`, `UNIX_TIMESTAMP(string)`, and `UNIX_TIMESTAMP(string, format)` with a literal format |

These common expressions are not supported yet, so a Calc that uses them runs on Flink:

- `IN`, `BETWEEN`, and several range conditions on one column, such as `a > 1 AND a < 5`
- Ordering comparisons on strings, such as `s > 'x'`
- Date and timestamp literals, and casts to or from date and time types
- Other built-in functions, such as `UPPER`, `SUBSTRING`, and `COALESCE`
- User-defined functions

### Kafka source

The `auron-kafka` connector reads and parses Kafka records natively. When a supported Calc reads directly from it, Auron runs both as one native plan, which avoids converting between columns and rows in between. This happens when:

- the Calc is the only consumer of the source,
- the table has no watermark, and
- no column uses a reserved name: `serialized_kafka_records_partition`, `serialized_kafka_records_offset`, or `serialized_kafka_records_timestamp`.

If one of these does not hold, a supported Calc still runs natively, as a separate operator.

## Use the Kafka source

```sql
CREATE TABLE users (
  event_time BIGINT,
  age INT,
  name STRING
) WITH (
  'connector' = 'auron-kafka',
  'topic' = 'users',
  'properties.bootstrap.servers' = 'localhost:9092',
  'properties.group.id' = 'auron-demo',
  'scan.startup.mode' = 'EARLIEST',
  'buffer.size' = '1',
  'format' = 'json'
);

SELECT name, age + 1 AS next_age FROM users WHERE age > 20;
```

To try this query on a topic with only a few records, also set `flink.auron.batchSize: 1` in `flink-conf.yaml` and restart. Otherwise the query shows no rows, as explained below.

### Topics with little traffic

By default, records are held back until there are thousands of them, and there is no time limit. On a topic with little traffic, results can be delayed for as long as it takes to collect that many records. There are two buffers, and both need to be small:

- `buffer.size`, a table option: the number of records the source reads before it processes them.
- `flink.auron.batchSize`, set in `flink-conf.yaml`: the number of rows Auron collects before it returns them to Flink. It applies to all native operators in the cluster.

Setting only `buffer.size` does not help. Small batches are less efficient, so keep the defaults for topics with a lot of traffic.

### Options

| Option | Required | Default | Description |
| --- | --- | --- | --- |
| `topic` | Yes | - | Topic to read. |
| `properties.bootstrap.servers` | Yes | - | Kafka brokers. |
| `properties.group.id` | Yes | - | Consumer group. |
| `format` | Yes | - | `json` or `protobuf`. |
| `scan.startup.mode` | No | `GROUP_OFFSET` | `GROUP_OFFSET`, `EARLIEST`, or `LATEST`. The values differ from those of Flink's Kafka connector. With `GROUP_OFFSET`, a consumer group that has no committed offsets starts at the end of the topic. Set `properties.auto.offset.reset` to `earliest` to start at the beginning instead. |
| `buffer.size` | No | `3000` | Number of records in a batch. The source waits until a batch is full. See [Topics with little traffic](#topics-with-little-traffic). |
| `partition.discovery.interval.ms` | No | `300000` | How often to look for new partitions. Zero or a negative value turns discovery off. |
| `nested.cols.field.mapping` | No | `{}` | JSON object that maps a table column to a nested field, for example `{"city":"address.city"}`. |
| `pb.desc.filename` | For `protobuf` | - | Name of the Protobuf descriptor file. The file must be on the job's classpath. |
| `pb.root.message` | For `protobuf` | - | Name of the root message. |
| `pb.skip.fields` | No | - | Comma-separated Protobuf fields to skip. |

Other `properties.*` options are passed to [librdkafka](https://github.com/confluentinc/librdkafka/blob/master/CONFIGURATION.md), which reads the records, and to a Java Kafka client, which looks up the partitions. Use values that both accept. Options that Auron does not recognize are ignored, including `properties.sasl.jaas.config`.

## Configuration

Set these options in Flink's configuration file, `flink-conf.yaml`, and restart the cluster and the SQL client. `SET` statements in a SQL session have no effect on them.

| Option | Default | Description |
| --- | --- | --- |
| `flink.auron.native.memory.size` | `268435456` (256 MiB) | Native memory size in bytes. |
| `flink.auron.batchSize` | `10000` | Target number of rows in a native batch. See [Topics with little traffic](#topics-with-little-traffic). |
| `flink.auron.failback.flink.engine.enabled` | `true` | Run a Calc on Flink when Auron does not support it. If `false`, the query fails instead. |
| `flink.auron.input.batch.statistics.enable` | `false` | Collect extra metrics about input batches. |

To find out whether a query is supported, set `flink.auron.failback.flink.engine.enabled` to `false` in a test environment and run `EXPLAIN` on the query. If a Calc is not supported, `EXPLAIN` fails with `Auron Calc conversion failed`.

## Known limitations

- Comparing a `DECIMAL` column with an integer using `>`, `>=`, `<`, or `<=`, as in `price > 1`, fails when the job runs. Turning on fallback does not help, because the Calc is accepted during planning.
- A Calc that passes on a `PROCTIME()` column fails when the job runs, also with fallback on.
- Stopping a job with a savepoint can hang when it uses the `auron-kafka` source ([#2318](https://github.com/apache/auron/issues/2318)). Regular checkpoints and savepoints that do not stop the job are not affected by this issue.
- The parallelism of the `auron-kafka` source must not be higher than the number of partitions. Otherwise the job fails with `No partitions found for topic`.
- The `auron-kafka` source cannot connect to brokers that require TLS or SASL.
- The `auron-kafka` source cannot read records compressed with zstd. The job keeps running and logs errors, but returns no rows.
- There is no native Kafka sink. Use Flink's own connectors to write results.
